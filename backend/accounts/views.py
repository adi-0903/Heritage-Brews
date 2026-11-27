import os
import re
import requests as http_requests
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth.models import User
from django.conf import settings
from django.db import IntegrityError
from django.db.models import Sum, Count, Q
from django.utils.crypto import get_random_string
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from .models import UserProfile
from .serializers import (
    RegisterSerializer, UserSerializer,
    ProfileUpdateSerializer, ChangePasswordSerializer,
    GoogleLoginSerializer, AdminUserSerializer,
)


class RegisterView(generics.CreateAPIView):
    """
    POST /api/auth/register/
    Create a new user account with profile.
    """
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        return Response({
            'message': 'Registration successful. Welcome to Heritage Brews!',
            'user': UserSerializer(user).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
        }, status=status.HTTP_201_CREATED)


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    GET  /api/auth/profile/ — Retrieve current user's full profile
    PUT  /api/auth/profile/ — Update profile + user fields
    """
    serializer_class = ProfileUpdateSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, _ = UserProfile.objects.get_or_create(user=self.request.user)
        return profile

    def retrieve(self, request, *args, **kwargs):
        UserProfile.objects.get_or_create(user=request.user)
        user = User.objects.select_related('profile__active_membership').get(pk=request.user.pk)
        return Response(UserSerializer(user).data)


class ChangePasswordView(generics.UpdateAPIView):
    """
    PUT /api/auth/password/change/
    Change the authenticated user's password.
    """
    serializer_class = ChangePasswordSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        return Response({'message': 'Password updated successfully.'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """
    POST /api/auth/logout/
    Blacklist the refresh token to log out.
    """
    refresh_token = request.data.get('refresh')
    if not refresh_token:
        return Response({'error': 'Refresh token is required.'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        token = RefreshToken(refresh_token)
        if str(token.get('user_id')) != str(request.user.id):
            return Response({'error': 'Token does not belong to the authenticated user.'}, status=status.HTTP_403_FORBIDDEN)
        token.blacklist()
        return Response({'message': 'Logged out successfully.'})
    except TokenError:
        return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


class GoogleLoginView(generics.GenericAPIView):
    """
    POST /api/auth/google/
    Login or Register via Google ID Token or OAuth Access Token
    """
    serializer_class = GoogleLoginSerializer
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token = serializer.validated_data.get('credential')
        access_token_str = serializer.validated_data.get('access_token') or request.data.get('access_token')

        client_id = (os.environ.get('GOOGLE_CLIENT_ID') or getattr(settings, 'GOOGLE_CLIENT_ID', '') or '').strip() or None
        if not client_id and not settings.DEBUG and not getattr(settings, 'IS_TESTING', False):
            return Response(
                {'error': 'Google authentication is not configured on this server.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            if token:
                idinfo = id_token.verify_oauth2_token(
                    token,
                    google_requests.Request(),
                    client_id,
                    clock_skew_in_seconds=60,
                )
                email = (idinfo.get('email') or '').strip().lower()
                raw_verified = idinfo.get('email_verified', False)
                email_verified = raw_verified is True or str(raw_verified).lower() == 'true'
                given_name = (idinfo.get('given_name') or '')[:150]
                family_name = (idinfo.get('family_name') or '')[:150]
            elif access_token_str:
                if client_id:
                    tokeninfo_res = http_requests.get(
                        'https://www.googleapis.com/oauth2/v3/tokeninfo',
                        params={'access_token': access_token_str},
                        timeout=5,
                    )
                    if not tokeninfo_res.ok:
                        return Response({'error': 'Invalid access token.'}, status=status.HTTP_400_BAD_REQUEST)
                    tokeninfo = tokeninfo_res.json()
                    if tokeninfo.get('aud') != client_id and tokeninfo.get('azp') != client_id:
                        return Response({'error': 'Access token audience mismatch.'}, status=status.HTTP_400_BAD_REQUEST)

                response = http_requests.get(
                    'https://www.googleapis.com/oauth2/v3/userinfo',
                    headers={'Authorization': f'Bearer {access_token_str}'},
                    timeout=5,
                )
                if not response.ok:
                    return Response({'error': 'Invalid access token.'}, status=status.HTTP_400_BAD_REQUEST)

                idinfo = response.json()
                email = (idinfo.get('email') or '').strip().lower()
                raw_verified = idinfo.get('email_verified', False)
                email_verified = raw_verified is True or str(raw_verified).lower() == 'true'
                given_name = (idinfo.get('given_name') or '')[:150]
                family_name = (idinfo.get('family_name') or '')[:150]
            else:
                return Response({'error': 'No token provided.'}, status=status.HTTP_400_BAD_REQUEST)

            if not email or not email_verified:
                return Response({'error': 'Verified Google email is required.'}, status=status.HTTP_400_BAD_REQUEST)

            user = User.objects.filter(email__iexact=email).first()
            if user and not user.is_active:
                return Response({'error': 'This account is inactive.'}, status=status.HTTP_403_FORBIDDEN)
            if not user:
                base_username = re.sub(r'[^a-zA-Z0-9_.-]', '', email.split('@')[0])[:130] or 'patron'
                username = base_username
                if User.objects.filter(username=username).exists():
                    username = f'{base_username}_{get_random_string(6)}'

                try:
                    user = User.objects.create_user(
                        username=username,
                        email=email,
                        first_name=given_name,
                        last_name=family_name,
                        password=get_random_string(32),
                    )
                except IntegrityError:
                    user = User.objects.filter(email__iexact=email).first()
                    if not user:
                        user = User.objects.create_user(
                            username=f'{base_username}_{get_random_string(8)}',
                            email=email,
                            first_name=given_name,
                            last_name=family_name,
                            password=get_random_string(32),
                        )

            refresh = RefreshToken.for_user(user)
            return Response({
                'message': 'Google login successful.',
                'user': UserSerializer(user).data,
                'tokens': {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                },
            }, status=status.HTTP_200_OK)

        except ValueError as e:
            print('Google Token Error:', str(e))
            return Response({'error': 'Google authentication failed.'}, status=status.HTTP_400_BAD_REQUEST)
        except http_requests.RequestException:
            return Response({'error': 'Unable to reach Google authentication service.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_stats_view(request):
    """
    GET /api/auth/admin/stats/
    Returns live statistics for the Admin Dashboard. Restricted to staff.
    """
    from orders.models import Order
    from reservations.models import Reservation
    from catalog.models import Product, SommelierCuration, GiftHamper

    revenue_sum = Order.objects.filter(payment_status='paid').exclude(status='cancelled').aggregate(total=Sum('total'))['total'] or 0
    total_revenue = f'₹{int(revenue_sum):,}'
    active_decrees = Order.objects.exclude(status__in=['delivered', 'cancelled']).count()

    total_res = Reservation.objects.count()
    confirmed_res = Reservation.objects.filter(status='confirmed').count()
    occupancy_rate = f'{int((confirmed_res / total_res) * 100)}%' if total_res > 0 else '0%'

    vault_item_count = (
        Product.objects.filter(is_available=True).count()
        + SommelierCuration.objects.filter(is_active=True).count()
        + GiftHamper.objects.filter(is_active=True).count()
    )

    total_patrons = User.objects.filter(is_staff=False, is_superuser=False).count()

    return Response({
        'total_revenue': total_revenue,
        'active_decrees': active_decrees,
        'haveli_occupancy': occupancy_rate,
        'vault_reserves': f'{vault_item_count} items',
        'total_patrons': total_patrons,
        'revenue_delta': 'Live',
        'occupancy_delta': 'Live',
    })


@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_users_list_view(request):
    """
    GET /api/auth/admin/users/
    Returns a list of all patrons with annotated order counts and spending (single query).
    """
    users = (
        User.objects.filter(is_staff=False, is_superuser=False)
        .annotate(
            annotated_order_count=Count('orders', distinct=True),
            annotated_total_spent=Sum(
                'orders__total',
                filter=Q(orders__payment_status='paid') & ~Q(orders__status='cancelled'),
            ),
        )
        .order_by('-date_joined')
    )
    serializer = AdminUserSerializer(users, many=True)
    return Response(serializer.data)
