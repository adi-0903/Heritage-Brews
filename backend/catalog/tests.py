from decimal import Decimal
from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from catalog.models import Category, Product
from memberships.models import MembershipTier
from rewards.models import RewardTier


class CatalogPaginationAndAdminCreateTests(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            username='catalogadmin',
            email='catadmin@heritagebrews.in',
            password='StrongPassword123!',
            is_staff=True,
        )
        self.category = Category.objects.create(name='Heritage Teas')

    def test_page_size_query_param_returns_all_items_up_to_limit(self):
        for i in range(22):
            Product.objects.create(
                category=self.category,
                name=f'Estate Reserve #{i}',
                description='Fine seasonal tea.',
                price=Decimal('250.00'),
                stock_quantity=10,
            )

        res = self.client.get(f"{reverse('product-list')}?page_size=100")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data['results']), 22)

    def test_admin_create_product_accepts_relative_images_path_and_rejects_invalid(self):
        self.client.force_authenticate(user=self.staff)
        url = reverse('admin-product-create')

        ok_res = self.client.post(
            url,
            {
                'category': self.category.id,
                'name': 'Monsoon Brew',
                'description': 'Rich heritage blend.',
                'price': '399.00',
                'image_url': '/images/zaffrani_chai_1775834455709.webp',
                'stock_quantity': 12,
            },
            format='json',
        )
        self.assertEqual(ok_res.status_code, status.HTTP_201_CREATED)

        bad_res = self.client.post(
            url,
            {
                'category': self.category.id,
                'name': 'Bad Image Brew',
                'description': 'Invalid image source.',
                'price': '399.00',
                'image_url': 'not a url',
                'stock_quantity': 12,
            },
            format='json',
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_multipart_create_defaults_items_live(self):
        self.client.force_authenticate(user=self.staff)
        prod_res = self.client.post(
            reverse('admin-product-create'),
            {
                'category': str(self.category.id),
                'name': 'FormData Live Tea',
                'description': 'Created via FormData without explicit flag.',
                'price': '450.00',
                'stock_quantity': '8',
            },
        )
        self.assertEqual(prod_res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(prod_res.data['is_available'])

        cur_res = self.client.post(
            reverse('admin-curation-create'),
            {
                'name': 'FormData Live Curation',
                'price': '2999.00',
                'stock_quantity': '5',
                'tagline': 'Rare Reserve',
                'badge_text': 'Royal',
                'features': '["2x Reserve"]',
            },
        )
        self.assertEqual(cur_res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(cur_res.data['is_active'])

    def test_admin_create_rejects_image_url_over_200_chars(self):
        self.client.force_authenticate(user=self.staff)
        too_long = 'https://example.com/' + ('a' * 190) + '.webp'
        res = self.client.post(
            reverse('admin-product-create'),
            {
                'category': self.category.id,
                'name': 'Long URL Brew',
                'description': 'Reject URL over model max_length.',
                'price': '299.00',
                'image_url': too_long,
                'stock_quantity': 5,
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


class SeedDataConsistencyTests(TestCase):
    def test_seed_data_populates_consistent_tiers_and_memberships(self):
        call_command('seed_data')
        self.assertTrue(MembershipTier.objects.filter(slug='grandmaster').exists())
        self.assertTrue(RewardTier.objects.filter(slug='naya_patron').exists())
        self.assertFalse(RewardTier.objects.filter(slug='pehla-cup').exists())
