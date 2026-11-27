from django.test import TestCase
from django.urls import reverse


class ArchiveImageProxyTests(TestCase):
    def test_rejects_path_traversal_and_missing_file(self):
        url = reverse('archive-image')

        for bad_name in ('', '../backend/manage.py', '../../etc/passwd', 'subdir/royal_seal.webp', '..'):
            response = self.client.get(f'{url}?file={bad_name}')
            self.assertEqual(response.status_code, 404, f'Expected 404 for {bad_name!r}')

    def test_serves_valid_webp_archive_image(self):
        url = reverse('archive-image')
        response = self.client.get(f'{url}?file=royal_seal.webp')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'image/webp')
        if hasattr(response, 'close'):
            response.close()

    def test_weather_telemetry_omits_internal_error_reason(self):
        response = self.client.get(reverse('weather-telemetry'))
        self.assertEqual(response.status_code, 200)
        estates = response.json().get('estates', {})
        self.assertIn('darjeeling', estates)
        for estate_data in estates.values():
            self.assertNotIn('error_reason', estate_data)
