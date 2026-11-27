from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import CustomBlend


class CustomBlendValidationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='blendpatron',
            email='blend@heritagebrews.in',
            password='StrongPassword123!',
        )

    def test_nan_spice_level_returns_400(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.post(
            reverse('blend-create'),
            {
                'name': 'Invalid NaN Blend',
                'spice_levels': {'elaichi': 'NaN'},
                'flavor_tags': ['floral'],
                'is_public': False,
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_model_save_ignores_non_finite_spice_levels(self):
        blend = CustomBlend.objects.create(
            user=self.user,
            name='Direct Save Blend',
            spice_levels={'elaichi': 'NaN', 'ginger': 80},
            flavor_tags=[],
            is_public=False,
        )
        self.assertEqual(blend.intensity_label, 'Bold')
