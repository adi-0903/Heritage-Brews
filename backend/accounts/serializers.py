from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db.models import Sum
from memberships.serializers import MembershipTierSerializer
from .models import UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    active_membership = MembershipTierSerializer(read_only=True)

    class Meta:
        model = UserProfile
        fields = [
            'phone', 'avatar', 'default_address', 'default_city',
            'default_pincode', 'tea_tokens', 'loyalty_tier',
            'next_tier_tokens', 'active_membership', 'created_at',
        ]
        read_only_fields = ['tea_tokens', 'loyalty_tier', 'next_tier_tokens', 'created_at']


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    tokens = serializers.IntegerField(source='profile.tea_tokens', read_only=True)
    loyalty_tier = serializers.CharField(source='profile.loyalty_tier', read_only=True)
    loyalty_tier_display = serializers.CharField(source='profile.get_loyalty_tier_display', read_only=True)
    next_tier_tokens = serializers.IntegerField(source='profile.next_tier_tokens', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'is_staff',
            'profile', 'tokens', 'loyalty_tier', 'loyalty_tier_display', 'next_tier_tokens',
        ]
        read_only_fields = ['id', 'tokens', 'loyalty_tier', 'loyalty_tier_display', 'next_tier_tokens', 'is_staff']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True)
    phone = serializers.CharField(write_only=True, required=False, default='')
    email = serializers.EmailField(required=True)
    first_name = serializers.CharField(required=False, allow_blank=True, default='')
    last_name = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = User
        fields = ['username', 'email', 'first_name', 'last_name', 'password', 'password2', 'phone']

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('A patron with this email address already exists in the registry.')
        return normalized

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return attrs

    def create(self, validated_data):
        phone = validated_data.pop('phone', '')
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        if phone:
            user.profile.phone = phone
            user.profile.save(update_fields=['phone'])
        return user


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Current password is incorrect.')
        return value


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Allows updating both User fields and Profile fields together."""
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', required=False, allow_blank=True)
    email = serializers.EmailField(source='user.email', required=False)

    class Meta:
        model = UserProfile
        fields = [
            'first_name', 'last_name', 'email',
            'phone', 'avatar', 'default_address', 'default_city', 'default_pincode',
        ]

    def validate_email(self, value):
        normalized = value.strip().lower()
        user = self.instance.user
        if User.objects.filter(email__iexact=normalized).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('This email address is already linked to another royal account.')
        return normalized

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        user = instance.user
        for attr, value in user_data.items():
            setattr(user, attr, value)
        if user_data:
            user.save()
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class GoogleLoginSerializer(serializers.Serializer):
    credential = serializers.CharField(required=False, allow_null=True)
    access_token = serializers.CharField(required=False, allow_null=True)


class AdminUserSerializer(serializers.ModelSerializer):
    order_count = serializers.SerializerMethodField()
    total_spent = serializers.SerializerMethodField()
    date_joined = serializers.DateTimeField(format='%d %B %Y', read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'order_count', 'total_spent', 'date_joined',
        ]

    def get_order_count(self, obj):
        return getattr(obj, 'annotated_order_count', None) if hasattr(obj, 'annotated_order_count') else obj.orders.count()

    def get_total_spent(self, obj):
        if hasattr(obj, 'annotated_total_spent'):
            return obj.annotated_total_spent or 0
        return obj.orders.filter(payment_status='paid').exclude(status='cancelled').aggregate(total=Sum('total'))['total'] or 0
