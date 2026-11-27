from datetime import datetime
from django.db import transaction
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from django.shortcuts import get_object_or_404
from .models import Reservation
from .serializers import ReservationSerializer, ReservationCreateSerializer


class GuestReservationLookupThrottle(SimpleRateThrottle):
    scope = 'guest_lookup'

    def get_cache_key(self, request, view):
        ident = request.user.pk if request.user and request.user.is_authenticated else self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': ident}

MAX_DAILY_RESERVATIONS = 20


def _mask_phone(phone):
    if not phone or len(phone) < 4:
        return '****'
    return ('*' * max(len(phone) - 4, 2)) + phone[-4:]


def _authorize_reservation_access(request, reservation):
    """Allow anonymous access only for guest bookings (`user is None`); patron bookings require owner or staff."""
    if reservation.user is None:
        return None
    if not request.user.is_authenticated:
        return Response(
            {'error': 'Authentication required for patron reservations.'},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    if reservation.user != request.user and not request.user.is_staff:
        return Response(
            {'error': 'You do not have permission to access this reservation.'},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None


class ReservationCreateView(generics.CreateAPIView):
    """POST /api/reservations/ — Create a new reservation."""
    serializer_class = ReservationCreateSerializer
    permission_classes = [AllowAny]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(user=user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_date = serializer.validated_data['date']
        scope = serializer.validated_data['scope']

        with transaction.atomic():
            active_on_date = Reservation.objects.select_for_update().filter(
                date=target_date,
                status__in=['pending', 'confirmed'],
            )
            if active_on_date.filter(scope='full').exists():
                return Response(
                    {'error': 'The Haveli is reserved for a Grand Buyout on this date.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if scope == 'full' and active_on_date.exists():
                return Response(
                    {'error': 'Grand Buyout is unavailable because existing reservations exist for this date.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if active_on_date.count() >= MAX_DAILY_RESERVATIONS:
                return Response(
                    {'error': 'All tasting slots are fully booked for this date.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            self.perform_create(serializer)

        reservation = serializer.instance
        return Response({
            'message': 'Reservation created successfully!',
            'confirmation_code': reservation.confirmation_code,
            'reservation': ReservationSerializer(reservation).data,
        }, status=status.HTTP_201_CREATED)


class ReservationListView(generics.ListAPIView):
    """GET /api/reservations/ — List user's reservations."""
    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Reservation.objects.filter(user=self.request.user)


class AdminReservationListView(generics.ListAPIView):
    """GET /api/reservations/admin/all/ — List all reservations for admins."""
    serializer_class = ReservationSerializer
    permission_classes = [IsAdminUser]
    queryset = Reservation.objects.all().order_by('-date', '-created_at')
    pagination_class = None


class AdminReservationUpdateView(generics.UpdateAPIView):
    """PUT /api/reservations/admin/<code>/ — Update reservation status."""
    serializer_class = ReservationSerializer
    permission_classes = [IsAdminUser]
    queryset = Reservation.objects.all()
    lookup_field = 'confirmation_code'

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        status_val = request.data.get('status')
        valid_statuses = dict(Reservation.STATUS_CHOICES)
        if status_val:
            if status_val not in valid_statuses:
                return Response(
                    {'error': f'Invalid status "{status_val}". Must be one of: {", ".join(valid_statuses.keys())}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            instance.status = status_val
            instance.save(update_fields=['status'])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
@throttle_classes([GuestReservationLookupThrottle])
def reservation_status(request, code):
    """GET /api/reservations/<code>/ — Check reservation status by confirmation code."""
    reservation = get_object_or_404(Reservation, confirmation_code=code)
    auth_error = _authorize_reservation_access(request, reservation)
    if auth_error is not None:
        return auth_error

    data = ReservationSerializer(reservation).data
    if reservation.user is None and not (request.user.is_authenticated and request.user.is_staff):
        data['phone'] = _mask_phone(data.get('phone'))
    return Response(data)


@api_view(['PUT'])
@permission_classes([AllowAny])
@throttle_classes([GuestReservationLookupThrottle])
def reservation_cancel(request, code):
    """PUT /api/reservations/<code>/cancel/ — Cancel a reservation."""
    reservation = get_object_or_404(Reservation, confirmation_code=code)
    auth_error = _authorize_reservation_access(request, reservation)
    if auth_error is not None:
        return auth_error

    if reservation.status in ['cancelled', 'completed']:
        return Response(
            {'error': f'Reservation is already {reservation.status}.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    reservation.status = 'cancelled'
    reservation.save(update_fields=['status'])
    data = ReservationSerializer(reservation).data
    if reservation.user is None and not (request.user.is_authenticated and request.user.is_staff):
        data['phone'] = _mask_phone(data.get('phone'))
    return Response({
        'message': 'Reservation cancelled successfully.',
        'reservation': data,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def reservation_availability(request):
    """GET /api/reservations/availability/?date=2026-04-15 — Check availability."""
    date_str = request.query_params.get('date')
    if not date_str:
        return Response({'error': 'date query parameter is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        parsed_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        return Response({'error': 'Invalid date format. Use YYYY-MM-DD.'}, status=status.HTTP_400_BAD_REQUEST)

    active_qs = Reservation.objects.filter(
        date=parsed_date,
        status__in=['pending', 'confirmed'],
    )
    has_full_buyout = active_qs.filter(scope='full').exists()
    existing = active_qs.count()

    available = 0 if has_full_buyout else max(0, MAX_DAILY_RESERVATIONS - existing)
    return Response({
        'date': date_str,
        'booked': existing,
        'available': available,
        'is_available': (not has_full_buyout) and existing < MAX_DAILY_RESERVATIONS,
        'full_buyout': has_full_buyout,
    })
