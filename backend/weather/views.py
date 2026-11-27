import logging
import mimetypes
import os
import random
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import requests
from django.conf import settings
from django.core.cache import cache
from django.http import FileResponse, Http404
from django.views import View
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger(__name__)


class ArchiveImageProxy(View):
    """
    Serves generated archival images safely from frontend/public/images.
    """
    def get(self, request):
        raw_filename = request.GET.get('file')
        if not raw_filename:
            raise Http404("Filename required.")

        # Reject path traversal and resolve safely within images directory
        safe_name = os.path.basename(raw_filename)
        if safe_name != raw_filename or safe_name in ('', '.', '..'):
            raise Http404("Invalid archival image name.")

        images_dir = os.path.realpath(os.path.join(settings.BASE_DIR, '..', 'frontend', 'public', 'images'))
        if not os.path.isdir(images_dir):
            raise Http404("Archival image repository unavailable.")

        file_path = os.path.realpath(os.path.join(images_dir, safe_name))
        if os.path.commonpath([images_dir, file_path]) != images_dir:
            raise Http404("Invalid archival image path.")

        if not os.path.isfile(file_path):
            # Support legacy .png request matching converted .webp asset
            stem, _ = os.path.splitext(safe_name)
            webp_candidate = os.path.realpath(os.path.join(images_dir, f"{stem}.webp"))
            if os.path.commonpath([images_dir, webp_candidate]) == images_dir and os.path.isfile(webp_candidate):
                file_path = webp_candidate
            elif safe_name == "cinematic_library_background.png":
                matches = [
                    f for f in os.listdir(images_dir)
                    if "cinematic_library_background" in f and os.path.isfile(os.path.join(images_dir, f))
                ]
                if not matches:
                    raise Http404(f"Archival image {safe_name} not found.")
                file_path = os.path.realpath(os.path.join(images_dir, matches[0]))
            else:
                raise Http404(f"Archival image {safe_name} not found.")

        _, ext = os.path.splitext(file_path.lower())
        explicit_types = {
            '.webp': 'image/webp',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.avif': 'image/avif',
        }
        content_type = explicit_types.get(ext) or mimetypes.guess_type(file_path)[0]
        return FileResponse(open(file_path, 'rb'), content_type=content_type or 'application/octet-stream')


# Process-level memory cache to handle multi-worker/serverless cold start cache misses
_WEATHER_MEM_CACHE = {}  # slug -> (timestamp, data)
_WEATHER_CACHE_LOCK = threading.Lock()

class WeatherProxyView(APIView):
    permission_classes = [AllowAny]
    
    # Heritage Estate Registry
    ESTATES = {
        'darjeeling': {'lat': 27.0371, 'lon': 88.2636, 'name': 'Makaibari Estate'},
        'assam': {'lat': 26.7509, 'lon': 94.2037, 'name': 'Dibrugarh Estate'},
        'nilgiri': {'lat': 11.3530, 'lon': 76.7950, 'name': 'Coonoor Estate'}
    }

    def get(self, request):
        api_key = getattr(settings, 'OPENWEATHER_API_KEY', None)
        results = {}
        now = time.time()
        
        slugs_to_fetch = []
        for slug in self.ESTATES.keys():
            cache_key = f"weather_{slug}"
            data = cache.get(cache_key)
            
            # Fallback to local memory cache if django cache misses (common in serverless/multiprocess)
            if not data:
                with _WEATHER_CACHE_LOCK:
                    mem_entry = _WEATHER_MEM_CACHE.get(slug)
                if mem_entry:
                    cached_time, cached_data = mem_entry
                    remaining = int(3600 - (now - cached_time))
                    if remaining > 0:
                        data = cached_data
                        cache.set(cache_key, data, remaining)  # Preserve original remaining TTL
            
            if data:
                results[slug] = data.copy() if hasattr(data, 'copy') else data
            else:
                slugs_to_fetch.append(slug)

        if slugs_to_fetch:
            def fetch_weather(slug):
                coords = self.ESTATES[slug]
                if api_key:
                    try:
                        clean_api_key = api_key.strip("'\" \t\r\n")
                        url = f"https://api.openweathermap.org/data/2.5/weather?lat={coords['lat']}&lon={coords['lon']}&appid={clean_api_key}&units=metric"
                        # Short timeout to avoid blocking thread for too long if OpenWeather is down/slow
                        response = requests.get(url, timeout=2.5)

                        if response.status_code == 200:
                            weather_json = response.json()
                            return {
                                'temp': round(weather_json['main']['temp']),
                                'condition': weather_json['weather'][0]['main'],
                                'description': weather_json['weather'][0]['description'],
                                'is_live': True
                            }
                        else:
                            try:
                                err_msg = response.json().get('message', 'Unknown Error')
                            except ValueError:
                                err_msg = response.text[:120] or 'Unknown Error'
                            logger.warning("OpenWeather error for %s (status %s): %s", slug, response.status_code, err_msg)
                            return self.get_mock_weather(slug)
                    except Exception as e:
                        logger.warning("Weather fetch failed for %s: %s", slug, e)
                        return self.get_mock_weather(slug)
                else:
                    return self.get_mock_weather(slug)

            with ThreadPoolExecutor(max_workers=len(slugs_to_fetch)) as executor:
                fetched_results = list(executor.map(fetch_weather, slugs_to_fetch))

            for slug, data in zip(slugs_to_fetch, fetched_results):
                ttl = 3600 if data.get('is_live') else 60
                cache.set(f"weather_{slug}", data, ttl)
                if data.get('is_live'):
                    with _WEATHER_CACHE_LOCK:
                        _WEATHER_MEM_CACHE[slug] = (now, data)
                results[slug] = data.copy() if hasattr(data, 'copy') else data

        # Final Privilege Check for Activation
        for slug in self.ESTATES.keys():
            if request.user.is_authenticated and hasattr(request.user, 'profile'):
                membership = request.user.profile.active_membership
                if membership and 'weather_live' in (membership.feature_keys or []):
                    results[slug]['is_activated'] = True
                    results[slug]['note'] = "Live Archival Syncing Active"
                else:
                    results[slug]['is_activated'] = False
                    if not results[slug].get('is_live'):
                        results[slug]['note'] = "Archival Simulation (Acquire Lineage for Live Sync)"
            else:
                results[slug]['is_activated'] = False

        return Response({
            'status': 'archival_telemetry_active',
            'estates': results
        })

    def get_mock_weather(self, slug):
        """Generates realistic atmospheric conditions for development."""
        conditions = [
            {'condition': 'Rain', 'description': 'misty mountain rain', 'temp_range': (16, 22)},
            {'condition': 'Clouds', 'description': 'heavy rolling mist', 'temp_range': (18, 24)},
            {'condition': 'Clear', 'description': 'golden hour clarity', 'temp_range': (22, 28)},
            {'condition': 'Drizzle', 'description': 'archival soft dew', 'temp_range': (17, 21)},
        ]
        
        # Consistent local RNG seeded per slug (never mutates global random state)
        rng = random.Random(slug)
        selected = rng.choice(conditions)

        return {
            'temp': rng.randint(*selected['temp_range']),
            'condition': selected['condition'],
            'description': selected['description'],
            'is_live': False,
            'note': 'Archival Simulation'
        }
