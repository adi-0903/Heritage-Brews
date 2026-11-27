from django.db import transaction
from django.db.models import F
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Order


@receiver(post_save, sender=Order)
def award_tokens_on_delivery(sender, instance, **kwargs):
    """
    Award tea tokens when an order is delivered and paid.
    Rule: 1 token per ₹100 spent.
    """
    if instance.status == 'delivered' and instance.payment_status == 'paid' and instance.tokens_earned == 0:
        tokens = int(instance.total / 100)
        if tokens <= 0:
            return

        with transaction.atomic():
            updated = Order.objects.filter(pk=instance.pk, tokens_earned=0).update(tokens_earned=tokens)
            if updated == 0:
                return

            instance.refresh_from_db()

            if instance.user:
                from accounts.models import UserProfile
                from rewards.models import TokenTransaction

                profile, _ = UserProfile.objects.select_for_update().get_or_create(user=instance.user)
                UserProfile.objects.filter(pk=profile.pk).update(tea_tokens=F('tea_tokens') + tokens)
                profile.refresh_from_db()
                profile.recalculate_tier()

                if not TokenTransaction.objects.filter(order=instance, transaction_type='earn').exists():
                    TokenTransaction.objects.create(
                        user=instance.user,
                        amount=tokens,
                        reason=f'Order {instance.order_number} delivered',
                        order=instance,
                    )


def sync_user_membership(user):
    """Recalculate active membership from remaining paid non-cancelled membership orders."""
    from accounts.models import UserProfile
    from .models import OrderItem

    with transaction.atomic():
        profile, _ = UserProfile.objects.select_for_update().get_or_create(user=user)
        best_item = (
            OrderItem.objects.filter(
                order__user=user,
                order__payment_status='paid',
                membership_tier__isnull=False,
            )
            .exclude(order__status='cancelled')
            .select_related('membership_tier')
            .order_by('-membership_tier__heritage_level')
            .first()
        )
        target_tier = best_item.membership_tier if best_item else None
        if profile.active_membership_id != (target_tier.id if target_tier else None):
            profile.active_membership = target_tier
            profile.save(update_fields=['active_membership'])


@receiver(post_save, sender=Order)
def activate_membership_on_payment(sender, instance, **kwargs):
    """
    Sync membership when a paid or refunded/cancelled membership order changes state.
    """
    if instance.user and instance.items.filter(membership_tier__isnull=False).exists():
        sync_user_membership(instance.user)
