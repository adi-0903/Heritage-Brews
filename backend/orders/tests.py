from decimal import Decimal
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from catalog.models import Category, GiftHamper, Product, SommelierCuration
from orders.models import Order


class OrderCheckoutAndPaymentTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='orderpatron',
            email='patron@heritagebrews.in',
            password='StrongPassword123!',
        )
        self.staff = User.objects.create_user(
            username='orderstaff',
            email='staff@heritagebrews.in',
            password='StrongPassword123!',
            is_staff=True,
        )
        self.category = Category.objects.create(name='Heritage Teas')
        self.product = Product.objects.create(
            id=1,
            category=self.category,
            name='Assam Gold Reserve',
            description='Single estate black tea',
            price=Decimal('250.00'),
            stock_quantity=5,
        )
        self.hamper = GiftHamper.objects.create(
            id=1,
            name='Shahi Diwali Trunk',
            description='Royal tea hamper',
            price=Decimal('2499.00'),
            occasion='diwali',
            stock_quantity=4,
        )
        self.curation = SommelierCuration.objects.create(
            name='Heritage Silver Box',
            price=Decimal('1499.00'),
            features=['3 rare harvests'],
            stock_quantity=3,
        )

    def _base_payload(self, items, payment_method='cod'):
        return {
            'patron_name': 'Aarav Singh',
            'phone': '9876543210',
            'address': '14 Civil Lines',
            'city': 'Jaipur',
            'pincode': '302001',
            'payment_method': payment_method,
            'items': items,
        }

    def test_product_and_hamper_same_id_do_not_collide(self):
        self.client.force_authenticate(user=self.user)
        url = reverse('order-list')

        res = self.client.post(
            url,
            self._base_payload([{'item_type': 'hamper', 'product': str(self.hamper.id), 'quantity': 2}]),
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(res.data['subtotal']), Decimal('4998.00'))
        self.assertEqual(Decimal(res.data['delivery_fee']), Decimal('0.00'))
        self.hamper.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(self.hamper.stock_quantity, 2)
        self.assertEqual(self.product.stock_quantity, 5)

    def test_curation_and_custom_blend_checkout_and_stock(self):
        self.client.force_authenticate(user=self.user)
        url = reverse('order-list')

        curation_res = self.client.post(
            url,
            self._base_payload([{'item_type': 'curation', 'slug': self.curation.slug, 'quantity': 1}]),
            format='json',
        )
        self.assertEqual(curation_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(curation_res.data['subtotal']), Decimal('1499.00'))
        self.curation.refresh_from_db()
        self.assertEqual(self.curation.stock_quantity, 2)

        blend_res = self.client.post(
            url,
            self._base_payload([{'item_type': 'custom_blend', 'name': 'Saffron Monsoon Blend', 'quantity': 1}]),
            format='json',
        )
        self.assertEqual(blend_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(blend_res.data['subtotal']), Decimal('350.00'))
        self.assertEqual(Decimal(blend_res.data['delivery_fee']), Decimal('50.00'))
        self.assertEqual(Decimal(blend_res.data['total']), Decimal('400.00'))

    def test_negative_and_zero_quantities_rejected_and_multi_item_rollback(self):
        self.client.force_authenticate(user=self.user)
        url = reverse('order-list')

        for bad_qty in (0, -2):
            res = self.client.post(
                url,
                self._base_payload([{'item_type': 'product', 'product': str(self.product.id), 'quantity': bad_qty}]),
                format='json',
            )
            self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

        # Item 1 has sufficient stock, Item 2 exceeds stock -> Item 1 must roll back
        res_fail = self.client.post(
            url,
            self._base_payload([
                {'item_type': 'product', 'product': str(self.product.id), 'quantity': 2},
                {'item_type': 'hamper', 'product': str(self.hamper.id), 'quantity': 99},
            ]),
            format='json',
        )
        self.assertEqual(res_fail.status_code, status.HTTP_400_BAD_REQUEST)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 5)

    def test_payment_verify_permission_enforcement(self):
        order = Order.objects.create(
            user=self.user,
            patron_name='Aarav Singh',
            phone='9876543210',
            address='14 Civil Lines',
            city='Jaipur',
            pincode='302001',
            subtotal=Decimal('500.00'),
            delivery_fee=Decimal('50.00'),
            discount=Decimal('0.00'),
            total=Decimal('550.00'),
            payment_method='upi',
            payment_status='pending',
            status='placed',
        )
        verify_url = reverse('payment-verify')
        payload = {'order_number': order.order_number, 'payment_id': 'pay_test_123'}

        anon_res = self.client.post(verify_url, payload, format='json')
        self.assertEqual(anon_res.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user)
        user_res = self.client.post(verify_url, payload, format='json')
        self.assertEqual(user_res.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.staff)
        staff_res = self.client.post(verify_url, payload, format='json')
        self.assertEqual(staff_res.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, 'paid')
        self.assertEqual(order.status, 'confirmed')

    def test_unavailable_product_does_not_fallback_to_same_id_hamper(self):
        self.product.is_available = False
        self.product.save(update_fields=['is_available'])
        self.client.force_authenticate(user=self.user)

        res = self.client.post(
            reverse('order-list'),
            self._base_payload([{'item_type': 'product', 'product': str(self.product.id), 'quantity': 1}]),
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.hamper.refresh_from_db()
        self.assertEqual(self.hamper.stock_quantity, 4)

    def test_membership_requires_digital_payment_and_activates_on_verify(self):
        from memberships.models import MembershipTier

        tier = MembershipTier.objects.create(
            title='Grandmaster Legacy',
            slug='grandmaster',
            price=Decimal('6999.00'),
            billing_cycle='Per Annum',
            heritage_level=2,
            discount_percentage=Decimal('20.00'),
            feature_keys=['vault_access', 'weather_live'],
        )
        self.client.force_authenticate(user=self.user)
        order_url = reverse('order-list')

        cod_res = self.client.post(
            order_url,
            self._base_payload([{'item_type': 'membership', 'slug': tier.slug, 'quantity': 1}], payment_method='cod'),
            format='json',
        )
        self.assertEqual(cod_res.status_code, status.HTTP_400_BAD_REQUEST)

        upi_res = self.client.post(
            order_url,
            self._base_payload([{'item_type': 'membership', 'slug': tier.slug, 'quantity': 1}], payment_method='upi'),
            format='json',
        )
        self.assertEqual(upi_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(upi_res.data['payment_status'], 'pending')
        self.user.profile.refresh_from_db()
        self.assertIsNone(self.user.profile.active_membership)

        init_res = self.client.post(
            reverse('payment-initiate'),
            {'order_number': upi_res.data['order_number']},
            format='json',
        )
        self.assertEqual(init_res.status_code, status.HTTP_200_OK)

        verify_res = self.client.post(
            reverse('payment-verify'),
            {'order_number': upi_res.data['order_number'], 'payment_id': init_res.data['payment_id']},
            format='json',
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.active_membership, tier)

    def test_token_redemption_spice_levels_and_cancel_restoration(self):
        self.user.profile.tea_tokens = 250
        self.user.profile.save(update_fields=['tea_tokens'])
        self.client.force_authenticate(user=self.user)

        payload = self._base_payload([
            {'item_type': 'product', 'product': str(self.product.id), 'quantity': 2},
            {'item_type': 'custom_blend', 'name': 'Royal Elaichi', 'quantity': 1, 'spice_levels': {'elaichi': 80}},
        ])
        payload['tokens_to_redeem'] = 200

        res = self.client.post(reverse('order-list'), payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['tokens_redeemed'], 200)
        self.assertEqual(Decimal(res.data['discount']), Decimal('100.00'))
        self.assertEqual(res.data['items'][1]['spice_levels'], {'elaichi': 80})

        self.user.profile.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(self.user.profile.tea_tokens, 50)
        self.assertEqual(self.product.stock_quantity, 3)

        cancel_res = self.client.put(
            reverse('order-cancel', kwargs={'order_number': res.data['order_number']})
        )
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_res.data['status'], 'cancelled')

        self.user.profile.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 5)
        self.assertEqual(self.user.profile.tea_tokens, 250)

    def test_refund_then_cancel_does_not_double_restore_and_revokes_membership(self):
        from memberships.models import MembershipTier

        tier = MembershipTier.objects.create(
            title='Grandmaster Legacy',
            slug='grandmaster-rev',
            price=Decimal('6999.00'),
            billing_cycle='Per Annum',
            heritage_level=2,
            discount_percentage=Decimal('20.00'),
            feature_keys=['vault_access'],
        )
        self.client.force_authenticate(user=self.user)
        order_res = self.client.post(
            reverse('order-list'),
            self._base_payload(
                [
                    {'item_type': 'product', 'product': str(self.product.id), 'quantity': 2},
                    {'item_type': 'membership', 'slug': tier.slug, 'quantity': 1},
                ],
                payment_method='upi',
            ),
            format='json',
        )
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        order_num = order_res.data['order_number']
        init_res = self.client.post(reverse('payment-initiate'), {'order_number': order_num}, format='json')
        self.client.post(
            reverse('payment-verify'),
            {'order_number': order_num, 'payment_id': init_res.data['payment_id']},
            format='json',
        )
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.active_membership, tier)

        self.client.force_authenticate(user=self.staff)
        admin_url = reverse('admin-order-update', kwargs={'order_number': order_num})
        ref_res = self.client.put(admin_url, {'payment_status': 'refunded'}, format='json')
        self.assertEqual(ref_res.status_code, status.HTTP_200_OK)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 5)
        self.user.profile.refresh_from_db()
        self.assertIsNone(self.user.profile.active_membership)

        # Cancelling afterward must NOT restore stock a second time
        can_res = self.client.put(admin_url, {'status': 'cancelled'}, format='json')
        self.assertEqual(can_res.status_code, status.HTTP_200_OK)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 5)

    def test_zero_total_token_order_marks_paid_immediately(self):
        self.user.profile.tea_tokens = 1000
        self.user.profile.save(update_fields=['tea_tokens'])
        self.curation.price = Decimal('500.00')
        self.curation.save(update_fields=['price'])

        self.client.force_authenticate(user=self.user)
        payload = self._base_payload(
            [{'item_type': 'curation', 'slug': self.curation.slug, 'quantity': 1}],
            payment_method='upi',
        )
        payload['tokens_to_redeem'] = 1000
        res = self.client.post(reverse('order-list'), payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(res.data['total']), Decimal('0.00'))
        self.assertEqual(res.data['payment_status'], 'paid')
        self.assertEqual(res.data['status'], 'confirmed')

    def test_zero_total_token_order_activates_membership_immediately(self):
        from memberships.models import MembershipTier

        tier = MembershipTier.objects.create(
            title='Zero Balance Archive',
            slug='zero-archive',
            price=Decimal('500.00'),
            billing_cycle='Per Annum',
            heritage_level=1,
            discount_percentage=Decimal('10.00'),
            feature_keys=['archive_basic'],
        )
        self.user.profile.tea_tokens = 1000
        self.user.profile.save(update_fields=['tea_tokens'])
        self.client.force_authenticate(user=self.user)

        payload = self._base_payload(
            [{'item_type': 'membership', 'slug': tier.slug, 'quantity': 1}],
            payment_method='upi',
        )
        payload['tokens_to_redeem'] = 1000
        res = self.client.post(reverse('order-list'), payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['payment_status'], 'paid')
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.active_membership, tier)

    def test_nan_spice_level_returns_400(self):
        self.client.force_authenticate(user=self.user)
        payload = self._base_payload(
            [{'item_type': 'custom_blend', 'name': 'NaN Test', 'quantity': 1, 'spice_levels': {'elaichi': 'NaN'}}],
        )
        res = self.client.post(reverse('order-list'), payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_cannot_mark_cancelled_order_paid(self):
        order = Order.objects.create(
            user=self.user,
            patron_name='Order Patron',
            phone='9876543210',
            address='10 Heritage Lane',
            city='Jaipur',
            pincode='302001',
            subtotal=Decimal('250.00'),
            total=Decimal('250.00'),
            payment_method='cod',
            status='cancelled',
            payment_status='pending',
        )
        self.client.force_authenticate(user=self.staff)
        res = self.client.put(
            reverse('admin-order-update', kwargs={'order_number': order.order_number}),
            {'payment_status': 'paid'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, 'pending')

    def test_cart_item_add_and_update_enforce_stock_cap(self):
        self.client.force_authenticate(user=self.user)
        add_res = self.client.post(
            reverse('cart-add'),
            {'product_id': self.product.id, 'quantity': 2},
            format='json',
        )
        self.assertEqual(add_res.status_code, status.HTTP_200_OK)
        item_id = add_res.data['items'][0]['id']

        bad_res = self.client.put(
            reverse('cart-item-update', kwargs={'pk': item_id}),
            {'quantity': 99},
            format='json',
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        ok_res = self.client.put(
            reverse('cart-item-update', kwargs={'pk': item_id}),
            {'quantity': 4},
            format='json',
        )
        self.assertEqual(ok_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ok_res.data['items'][0]['quantity'], 4)
