import hashlib
import hmac
import os
import uuid
from decimal import Decimal
from django.db import transaction
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import UserProfile
from catalog.models import Product, GiftHamper, SommelierCuration
from memberships.models import MembershipTier
from rewards.models import TokenTransaction
from .models import Cart, CartItem, Order, OrderItem
from .signals import sync_user_membership
from .serializers import (
    CartSerializer, AddToCartSerializer, UpdateCartItemSerializer,
    OrderSerializer, PlaceOrderSerializer,
)

CUSTOM_BLEND_PRICE = Decimal('350.00')


def get_or_create_cart(request):
    """Get the cart for the current user or session with items prefetched."""
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
    else:
        if not request.session.session_key:
            request.session.create()
        cart, _ = Cart.objects.get_or_create(session_key=request.session.session_key)
    return Cart.objects.prefetch_related('items__product').get(pk=cart.pk)


class CartView(APIView):
    """GET /api/cart/ — View current cart"""
    permission_classes = [AllowAny]

    def get(self, request):
        cart = get_or_create_cart(request)
        return Response(CartSerializer(cart).data)


class CartItemAddView(APIView):
    """POST /api/cart/items/ — Add item to cart"""
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = get_object_or_404(
            Product.objects.select_for_update(),
            id=serializer.validated_data['product_id'],
            is_available=True,
        )
        cart = get_or_create_cart(request)
        if request.user.is_authenticated:
            cart = Cart.objects.select_for_update().get(pk=cart.pk)
        qty = serializer.validated_data['quantity']

        cart_item, created = CartItem.objects.select_for_update().get_or_create(
            cart=cart, product=product, defaults={'quantity': qty}
        )
        new_qty = qty if created else cart_item.quantity + qty
        if new_qty > product.stock_quantity:
            return Response(
                {'error': f'Only {product.stock_quantity} units of {product.name} available.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not created:
            cart_item.quantity = new_qty
            cart_item.save(update_fields=['quantity'])

        cart = Cart.objects.prefetch_related('items__product').get(pk=cart.pk)
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class CartItemUpdateView(APIView):
    """
    PUT    /api/cart/items/<id>/ — Update item quantity
    DELETE /api/cart/items/<id>/ — Remove item
    """
    permission_classes = [AllowAny]

    @transaction.atomic
    def put(self, request, pk):
        cart = get_or_create_cart(request)
        cart_item = get_object_or_404(
            CartItem.objects.select_for_update().select_related('product'),
            id=pk,
            cart=cart,
        )
        product = Product.objects.select_for_update().get(pk=cart_item.product_id)
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_qty = serializer.validated_data['quantity']
        if new_qty <= 0:
            cart_item.delete()
        else:
            if new_qty > product.stock_quantity:
                return Response(
                    {'error': f'Only {product.stock_quantity} units available.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            cart_item.quantity = new_qty
            cart_item.save(update_fields=['quantity'])

        cart = Cart.objects.prefetch_related('items__product').get(pk=cart.pk)
        return Response(CartSerializer(cart).data)

    def delete(self, request, pk):
        cart = get_or_create_cart(request)
        cart_item = get_object_or_404(CartItem, id=pk, cart=cart)
        cart_item.delete()
        cart = Cart.objects.prefetch_related('items__product').get(pk=cart.pk)
        return Response(CartSerializer(cart).data)


class CartClearView(APIView):
    """DELETE /api/cart/clear/ — Clear entire cart."""
    permission_classes = [AllowAny]

    def delete(self, request):
        cart = get_or_create_cart(request)
        cart.items.all().delete()
        cart = Cart.objects.prefetch_related('items__product').get(pk=cart.pk)
        return Response(CartSerializer(cart).data)


# ──────────────── Orders ────────────────

def _abort_order(message):
    transaction.set_rollback(True)
    return Response({'error': message}, status=status.HTTP_400_BAD_REQUEST)


def _restore_order_inventory_and_tokens(order):
    """Idempotently restore decremented stock and reconcile earned/redeemed tokens on cancel or refund."""
    if not order.inventory_restored:
        for item in order.items.select_related('product', 'gift_hamper', 'sommelier_curation'):
            if item.product_id:
                Product.objects.filter(pk=item.product_id).update(stock_quantity=F('stock_quantity') + item.quantity)
            elif item.gift_hamper_id:
                GiftHamper.objects.filter(pk=item.gift_hamper_id).update(stock_quantity=F('stock_quantity') + item.quantity)
            elif item.sommelier_curation_id:
                SommelierCuration.objects.filter(pk=item.sommelier_curation_id).update(
                    stock_quantity=F('stock_quantity') + item.quantity
                )

    if order.user:
        profile, _ = UserProfile.objects.select_for_update().get_or_create(user=order.user)
        if not order.inventory_restored and order.tokens_redeemed > 0 and not TokenTransaction.objects.filter(
            order=order, transaction_type='bonus', reason__startswith='Refunded redeemed tokens'
        ).exists():
            UserProfile.objects.filter(pk=profile.pk).update(tea_tokens=F('tea_tokens') + order.tokens_redeemed)
            TokenTransaction.objects.create(
                user=order.user,
                amount=order.tokens_redeemed,
                transaction_type='bonus',
                reason=f'Refunded redeemed tokens for cancelled order {order.order_number}',
                order=order,
            )

        if order.tokens_earned > 0:
            profile.refresh_from_db()
            clawback = min(profile.tea_tokens, order.tokens_earned)
            if clawback > 0:
                UserProfile.objects.filter(pk=profile.pk).update(tea_tokens=F('tea_tokens') - clawback)
                profile.refresh_from_db()
                profile.recalculate_tier()
                TokenTransaction.objects.create(
                    user=order.user,
                    amount=-clawback,
                    transaction_type='redeem',
                    reason=f'Reversed earned tokens for cancelled/refunded order {order.order_number}',
                    order=order,
                )
            Order.objects.filter(pk=order.pk).update(tokens_earned=0)
            order.tokens_earned = 0

    if not order.inventory_restored:
        Order.objects.filter(pk=order.pk).update(inventory_restored=True)
        order.inventory_restored = True


class OrderListView(APIView):
    """
    GET  /api/orders/ — List user's orders
    POST /api/orders/ — Place a new order
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related('items').order_by('-created_at')
        return Response(OrderSerializer(orders, many=True).data)

    @transaction.atomic
    def post(self, request):
        serializer = PlaceOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        passed_items = data.get('items', [])
        cart_items_data = []
        used_backend_cart = False

        if passed_items:
            # Acquire row locks in deterministic ascending ID order to avoid multi-item deadlocks
            product_ids = sorted({
                int(str(i.get('product', '')).strip())
                for i in passed_items
                if (i.get('item_type') or 'product') == 'product' and str(i.get('product', '')).strip().isdigit()
            })
            hamper_ids = sorted({
                int(str(i.get('product', '')).strip())
                for i in passed_items
                if i.get('item_type') == 'hamper' and str(i.get('product', '')).strip().isdigit()
            })
            curation_ids = sorted({
                int(str(i.get('product', '')).strip())
                for i in passed_items
                if i.get('item_type') == 'curation' and str(i.get('product', '')).strip().isdigit()
            })
            curation_slugs = sorted({
                i.get('slug')
                for i in passed_items
                if i.get('item_type') == 'curation' and not str(i.get('product', '')).strip().isdigit() and i.get('slug')
            })

            locked_products = {
                p.id: p
                for p in Product.objects.select_for_update().select_related('category').filter(id__in=product_ids, is_available=True).order_by('id')
            }
            locked_hampers = {
                h.id: h
                for h in GiftHamper.objects.select_for_update().filter(id__in=hamper_ids, is_active=True).order_by('id')
            }
            curation_query = Q()
            if curation_ids:
                curation_query |= Q(id__in=curation_ids)
            if curation_slugs:
                curation_query |= Q(slug__in=curation_slugs)
            locked_curations = (
                {
                    c.id: c
                    for c in SommelierCuration.objects.select_for_update()
                    .filter(curation_query, is_active=True)
                    .order_by('id')
                }
                if (curation_ids or curation_slugs)
                else {}
            )

            curations_by_slug = {c.slug: c for c in locked_curations.values()}

            for item in passed_items:
                item_type = item.get('item_type', 'product')
                raw_id = str(item.get('product', '')).strip()
                qty = int(item.get('quantity', 1))

                if raw_id.startswith('MEMB-') or item_type == 'membership':
                    slug = item.get('slug') or raw_id.replace('MEMB-', '')
                    tier = MembershipTier.objects.filter(slug=slug, is_active=True).first()
                    if not tier:
                        return _abort_order(f'Membership tier {slug} not found.')
                    cart_items_data.append({
                        'product': None,
                        'gift_hamper': None,
                        'sommelier_curation': None,
                        'membership_tier': tier,
                        'is_hamper': False,
                        'is_curation': False,
                        'name': f'{tier.title} Membership',
                        'quantity': 1,
                        'price': tier.price,
                        'spice_levels': {},
                    })
                elif item_type == 'custom_blend':
                    blend_name = (item.get('name') or 'Bespoke Chai Masala').strip()[:200]
                    raw_spices = item.get('spice_levels') or {}
                    cart_items_data.append({
                        'product': None,
                        'gift_hamper': None,
                        'sommelier_curation': None,
                        'membership_tier': None,
                        'is_hamper': False,
                        'is_curation': False,
                        'name': blend_name,
                        'quantity': qty,
                        'price': CUSTOM_BLEND_PRICE,
                        'spice_levels': raw_spices if isinstance(raw_spices, dict) else {},
                    })
                elif item_type == 'curation':
                    curation = (
                        locked_curations.get(int(raw_id))
                        if raw_id.isdigit()
                        else curations_by_slug.get(item.get('slug'))
                    )
                    if not curation:
                        return _abort_order('Sommelier curation not found.')
                    if curation.stock_quantity < qty:
                        return _abort_order(f'{curation.name} has insufficient stock ({curation.stock_quantity} remaining).')
                    curation.stock_quantity -= qty
                    SommelierCuration.objects.filter(pk=curation.pk).update(stock_quantity=F('stock_quantity') - qty)
                    cart_items_data.append({
                        'product': None,
                        'gift_hamper': None,
                        'sommelier_curation': curation,
                        'membership_tier': None,
                        'is_hamper': False,
                        'is_curation': True,
                        'name': curation.name,
                        'quantity': qty,
                        'price': curation.price,
                        'spice_levels': {},
                    })
                elif item_type == 'hamper':
                    if not raw_id.isdigit():
                        return _abort_order(f'Invalid hamper ID: {raw_id}')
                    hamper = locked_hampers.get(int(raw_id))
                    if not hamper:
                        return _abort_order(f'Gift hamper with ID {raw_id} not found.')
                    if hamper.stock_quantity < qty:
                        return _abort_order(f'{hamper.name} has insufficient stock ({hamper.stock_quantity} remaining).')
                    hamper.stock_quantity -= qty
                    GiftHamper.objects.filter(pk=hamper.pk).update(stock_quantity=F('stock_quantity') - qty)
                    cart_items_data.append({
                        'product': None,
                        'gift_hamper': hamper,
                        'sommelier_curation': None,
                        'membership_tier': None,
                        'is_hamper': True,
                        'is_curation': False,
                        'name': hamper.name,
                        'quantity': qty,
                        'price': hamper.price,
                        'spice_levels': {},
                    })
                else:
                    if not raw_id.isdigit():
                        return _abort_order(f'Invalid product ID: {raw_id}')
                    product = locked_products.get(int(raw_id))
                    if not product:
                        return _abort_order(f'Product with ID {raw_id} not found or unavailable.')
                    if product.stock_quantity < qty:
                        return _abort_order(f'{product.name} has insufficient stock ({product.stock_quantity} remaining).')
                    product.stock_quantity -= qty
                    Product.objects.filter(pk=product.pk).update(stock_quantity=F('stock_quantity') - qty)
                    cart_items_data.append({
                        'product': product,
                        'gift_hamper': None,
                        'sommelier_curation': None,
                        'membership_tier': None,
                        'is_hamper': False,
                        'is_curation': False,
                        'name': product.name,
                        'quantity': qty,
                        'price': product.price,
                        'spice_levels': {},
                    })
        else:
            cart = Cart.objects.select_for_update().filter(user=request.user).first()
            if not cart:
                return _abort_order('Your cart is empty.')
            db_items = list(cart.items.select_related('product__category').order_by('product_id'))
            if not db_items:
                return _abort_order('Your cart is empty.')
            used_backend_cart = True
            for item in db_items:
                product = Product.objects.select_for_update().select_related('category').get(pk=item.product_id)
                if not product.is_available or product.stock_quantity < item.quantity:
                    return _abort_order(f'{product.name} is out of stock or has insufficient quantity.')
                Product.objects.filter(pk=product.pk).update(stock_quantity=F('stock_quantity') - item.quantity)
                cart_items_data.append({
                    'product': product,
                    'membership_tier': None,
                    'is_hamper': False,
                    'is_curation': False,
                    'name': product.name,
                    'quantity': item.quantity,
                    'price': product.price,
                })

        raw_subtotal = sum(item['price'] * item['quantity'] for item in cart_items_data)

        discount_amount = Decimal('0.00')
        profile = getattr(request.user, 'profile', None)
        active_membership = getattr(profile, 'active_membership', None) if profile else None

        if active_membership:
            discount_rate = Decimal(str(active_membership.discount_percentage)) / Decimal('100')
            discountable_total = sum(
                item['price'] * item['quantity']
                for item in cart_items_data
                if not item.get('membership_tier')
            )
            discount_amount = (discountable_total * discount_rate).quantize(Decimal('0.01'))

        net_subtotal = raw_subtotal - discount_amount

        has_membership_item = any(item.get('membership_tier') for item in cart_items_data)
        if has_membership_item and data['payment_method'] == 'cod':
            return _abort_order('Lineage memberships require digital payment (UPI, Card, or Banking).')

        requested_tokens = int(data.get('tokens_to_redeem') or 0)
        tokens_redeemed = 0
        if requested_tokens >= 100 and net_subtotal > Decimal('0.00'):
            locked_profile, _ = UserProfile.objects.select_for_update().get_or_create(user=request.user)
            max_usable_blocks = int(net_subtotal // Decimal('50.00'))
            requested_blocks = requested_tokens // 100
            blocks_to_use = min(requested_blocks, max_usable_blocks)
            actual_tokens = blocks_to_use * 100
            if actual_tokens > 0:
                if locked_profile.tea_tokens < actual_tokens:
                    return _abort_order('Insufficient tea tokens for redemption.')
                token_discount = Decimal(blocks_to_use) * Decimal('50.00')
                UserProfile.objects.filter(pk=locked_profile.pk).update(tea_tokens=F('tea_tokens') - actual_tokens)
                discount_amount += token_discount
                net_subtotal -= token_discount
                tokens_redeemed = actual_tokens

        has_free_shipping_item = any(
            item['is_hamper']
            or item['is_curation']
            or item.get('membership_tier')
            or (item['product'] and item['product'].category.name in ['Gifts', 'Hampers', 'Curations & Gifts'])
            for item in cart_items_data
        )
        delivery_fee = Decimal('0.00') if (has_free_shipping_item or net_subtotal >= Decimal('600.00')) else Decimal('50.00')
        total = net_subtotal + delivery_fee
        fully_covered_by_tokens = total <= Decimal('0.00')

        order = Order.objects.create(
            user=request.user,
            patron_name=data['patron_name'],
            phone=data['phone'],
            address=data['address'],
            city=data['city'],
            pincode=data['pincode'],
            special_instructions=data.get('special_instructions', ''),
            subtotal=raw_subtotal,
            discount=discount_amount,
            delivery_fee=delivery_fee,
            total=max(Decimal('0.00'), total),
            payment_method=data['payment_method'],
            payment_status='paid' if fully_covered_by_tokens else 'pending',
            status='confirmed' if (data['payment_method'] == 'cod' or fully_covered_by_tokens) else 'placed',
            tokens_redeemed=tokens_redeemed,
        )

        if tokens_redeemed > 0:
            TokenTransaction.objects.create(
                user=request.user,
                amount=-tokens_redeemed,
                transaction_type='redeem',
                reason=f'Redeemed {tokens_redeemed} tokens on Order {order.order_number}',
                order=order,
            )

        for item in cart_items_data:
            OrderItem.objects.create(
                order=order,
                product=item.get('product'),
                gift_hamper=item.get('gift_hamper'),
                sommelier_curation=item.get('sommelier_curation'),
                membership_tier=item.get('membership_tier'),
                product_name=item['name'],
                product_price=item['price'],
                quantity=item['quantity'],
                spice_levels=item.get('spice_levels') or {},
            )

        if used_backend_cart:
            cart.items.all().delete()

        if has_membership_item and order.payment_status == 'paid':
            sync_user_membership(request.user)

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    """GET /api/orders/<order_number>/ — Order detail with items."""
    permission_classes = [IsAuthenticated]

    def get(self, request, order_number):
        qs = Order.objects.prefetch_related('items')
        if request.user.is_staff:
            order = get_object_or_404(qs, order_number=order_number)
        else:
            order = get_object_or_404(qs, order_number=order_number, user=request.user)
        return Response(OrderSerializer(order).data)


class AdminOrderListView(APIView):
    """GET /api/orders/admin/all/ — List all orders for admins"""
    permission_classes = [IsAdminUser]

    def get(self, request):
        orders = Order.objects.all().prefetch_related('items').order_by('-created_at')
        return Response(OrderSerializer(orders, many=True).data)


class AdminOrderUpdateView(APIView):
    """PUT /api/orders/admin/<order_number>/ — Update order status for admins"""
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def put(self, request, order_number):
        order = get_object_or_404(Order.objects.select_for_update(), order_number=order_number)
        prev_status = order.status
        prev_payment_status = order.payment_status

        status_val = request.data.get('status')
        payment_status_val = request.data.get('payment_status')

        valid_statuses = dict(Order.STATUS_CHOICES)
        valid_payment_statuses = dict(Order.PAYMENT_STATUS_CHOICES)

        if status_val:
            if status_val not in valid_statuses:
                return Response({'error': 'Invalid order status.'}, status=status.HTTP_400_BAD_REQUEST)
            if prev_status == 'cancelled' and status_val != 'cancelled':
                return Response({'error': 'Cancelled orders cannot be reopened.'}, status=status.HTTP_400_BAD_REQUEST)
            if prev_status == 'delivered' and status_val == 'cancelled':
                return Response(
                    {'error': 'Delivered orders must be marked refunded rather than cancelled.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            order.status = status_val
        if payment_status_val:
            if payment_status_val not in valid_payment_statuses:
                return Response({'error': 'Invalid payment status.'}, status=status.HTTP_400_BAD_REQUEST)
            if prev_payment_status == 'refunded' and payment_status_val != 'refunded':
                return Response({'error': 'Refunded payments cannot be reopened.'}, status=status.HTTP_400_BAD_REQUEST)
            if order.status == 'cancelled' and payment_status_val == 'paid':
                return Response(
                    {'error': 'Cancelled orders cannot be marked paid.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            order.payment_status = payment_status_val

        newly_cancelled = prev_status != 'cancelled' and order.status == 'cancelled'
        newly_refunded = prev_payment_status != 'refunded' and order.payment_status == 'refunded'

        if newly_cancelled or newly_refunded:
            _restore_order_inventory_and_tokens(order)

        order.save()
        return Response(OrderSerializer(order).data)


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def order_cancel(request, order_number):
    """PUT /api/orders/<order_number>/cancel/ — Patron cancels an unshipped order."""
    order = get_object_or_404(Order.objects.select_for_update(), order_number=order_number)
    if order.user != request.user and not request.user.is_staff:
        return Response({'error': 'You do not have permission for this order.'}, status=status.HTTP_403_FORBIDDEN)
    if order.status not in ('placed', 'confirmed'):
        return Response(
            {'error': f'Orders in "{order.status}" status cannot be cancelled online.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    order.status = 'cancelled'
    _restore_order_inventory_and_tokens(order)
    order.save()
    return Response(OrderSerializer(order).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def payment_initiate(request):
    """
    POST /api/orders/payments/initiate/
    Payment initiation scoped to the authenticated order owner or admin.
    """
    order_number = request.data.get('order_number')
    if not order_number:
        return Response({'error': 'order_number is required.'}, status=status.HTTP_400_BAD_REQUEST)

    order = get_object_or_404(Order.objects.select_for_update(), order_number=order_number)
    if order.user != request.user and not request.user.is_staff:
        return Response({'error': 'You do not have permission for this order.'}, status=status.HTTP_403_FORBIDDEN)
    if order.status == 'cancelled':
        return Response({'error': 'Cannot initiate payment for a cancelled order.'}, status=status.HTTP_400_BAD_REQUEST)
    if order.payment_method == 'cod':
        return Response({'error': 'Cash on Arrival orders do not use online payment initiation.'}, status=status.HTTP_400_BAD_REQUEST)
    if order.payment_status in ('paid', 'refunded'):
        return Response({'error': f'Order payment is already {order.payment_status}.'}, status=status.HTTP_400_BAD_REQUEST)

    payment_token = f"pay_{order.order_number.replace('-', '')}_{uuid.uuid4().hex[:10]}"
    order.payment_id = payment_token
    order.save(update_fields=['payment_id'])

    return Response({
        'order_number': order.order_number,
        'amount': float(order.total),
        'currency': 'INR',
        'payment_id': payment_token,
        'gateway': 'sandbox',
        'status': 'created',
        'message': 'Payment initiation created.',
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@transaction.atomic
def payment_verify(request):
    """
    POST /api/orders/payments/verify/
    Verifies server-issued initiation token (or Razorpay HMAC if gateway order was created) for owner / staff.
    """
    order_number = request.data.get('order_number')
    payment_id = request.data.get('payment_id')
    signature = request.data.get('razorpay_signature', '')
    razorpay_order_id = request.data.get('razorpay_order_id', '')

    if not order_number or not payment_id:
        return Response({'error': 'order_number and payment_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

    order = get_object_or_404(Order.objects.select_for_update(), order_number=order_number)
    if order.status == 'cancelled':
        return Response({'error': 'Cannot verify payment for a cancelled order.'}, status=status.HTTP_400_BAD_REQUEST)
    if order.payment_status in ('paid', 'refunded'):
        return Response({'error': f'Order payment is already {order.payment_status}.'}, status=status.HTTP_400_BAD_REQUEST)
    if order.payment_method == 'cod' and not request.user.is_staff:
        return Response({'error': 'Cash on Arrival orders must be confirmed on delivery.'}, status=status.HTTP_400_BAD_REQUEST)

    gateway_secret = os.getenv('RAZORPAY_KEY_SECRET', '').strip()
    is_owner_with_initiated_token = (
        order.user == request.user
        and bool(order.payment_id)
        and hmac.compare_digest(order.payment_id, str(payment_id))
    )

    if not request.user.is_staff:
        if not is_owner_with_initiated_token:
            return Response(
                {'error': 'Payment verification requires a valid server-initiated payment session or admin confirmation.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if (razorpay_order_id or signature) and gateway_secret:
            expected_sig = hmac.new(
                gateway_secret.encode('utf-8'),
                f'{razorpay_order_id}|{payment_id}'.encode('utf-8'),
                hashlib.sha256,
            ).hexdigest()
            if not signature or not hmac.compare_digest(expected_sig, str(signature)):
                return Response({'error': 'Invalid payment gateway signature.'}, status=status.HTTP_403_FORBIDDEN)

    order.payment_status = 'paid'
    order.payment_id = payment_id
    if order.status == 'placed':
        order.status = 'confirmed'
    order.save()

    return Response({
        'message': 'Payment verified successfully!',
        'order_number': order.order_number,
        'status': order.status,
        'payment_status': order.payment_status,
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_user_orders_view(request, user_id):
    """
    GET /api/orders/admin/user/<user_id>/
    Returns all orders for a specific user.
    """
    orders = Order.objects.filter(user_id=user_id).prefetch_related('items').order_by('-created_at')
    return Response(OrderSerializer(orders, many=True).data)
