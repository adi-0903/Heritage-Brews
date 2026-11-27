"""
Heritage Brews — Database Seed Command
Populates the database with all data currently hardcoded in the frontend.

Usage: python manage.py seed_data
"""

import os
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from blends.models import SpiceOption
from content.models import BlogPost, Estate, Farmer


class Command(BaseCommand):
    help = 'Idempotently seeds catalog, memberships, rewards, blends, estates, stories, and admin.'

    def handle(self, *args, **kwargs):
        self.stdout.write(self.style.WARNING('🌱 Seeding Heritage Brews database...'))

        call_command('seed_catalog', stdout=self.stdout)
        self._seed_spice_options()
        self._seed_estates_and_farmers()
        self._seed_blog_posts()
        self._create_superuser()

        self.stdout.write(self.style.SUCCESS('✅ Database seeded successfully!'))

    def _seed_spice_options(self):
        spices = [
            {'name_en': 'Elaichi', 'name_hi': 'इलायची', 'description': 'Green Cardamom • Sweet & Floral', 'icon': 'local_florist', 'default_intensity': 30, 'display_order': 1},
            {'name_en': 'Adrak', 'name_hi': 'अदरक', 'description': 'Dried Ginger • Sharp & Zesty', 'icon': 'eco', 'default_intensity': 60, 'display_order': 2},
            {'name_en': 'Laung', 'name_hi': 'लौंग', 'description': 'Cloves • Intensely Pungent', 'icon': 'park', 'default_intensity': 15, 'display_order': 3},
            {'name_en': 'Dalchini', 'name_hi': 'दालचीनी', 'description': 'Cinnamon • Woody & Sweet', 'icon': 'forest', 'default_intensity': 45, 'display_order': 4},
            {'name_en': 'Saunf', 'name_hi': 'सौंफ', 'description': 'Fennel • Cooling & Refreshing', 'icon': 'filter_vintage', 'default_intensity': 20, 'display_order': 5},
            {'name_en': 'Kesar', 'name_hi': 'केसर', 'description': 'Saffron • Earthy & Regal', 'icon': 'diamond', 'default_intensity': 10, 'display_order': 6},
        ]
        for spice_data in spices:
            SpiceOption.objects.get_or_create(name_en=spice_data['name_en'], defaults=spice_data)
        self.stdout.write(f'  ✓ {len(spices)} spice options created')

    def _seed_estates_and_farmers(self):
        estates_data = [
            {
                'name': 'Darjeeling Heritage Gardens',
                'tagline': 'The Champagne of Teas',
                'description': 'At 6,700 feet in the misty Himalayan foothills, our Darjeeling gardens produce the world\'s most celebrated muscatel teas. The unique terroir — cool temperatures, high rainfall, and volcanic soil — creates a flavour profile that cannot be replicated anywhere on Earth.',
                'altitude': '6,700 ft',
                'region': 'West Bengal',
                'map_latitude': 27.0360,
                'map_longitude': 88.2627,
                'display_order': 1,
                'farmers': [
                    {'name': 'Anirudh Sharma', 'generation': '4th Generation Grower', 'bio': 'Anirudh has tended these slopes since childhood, following the lunar picking calendar passed down from his great-grandfather.', 'quote': 'The mountain teaches patience. The leaf teaches humility.'},
                ],
            },
            {
                'name': 'Assam Royal Estate',
                'tagline': 'Bold & Malty Tradition',
                'description': 'The lush lowlands of the Brahmaputra valley produce India\'s most robust teas. Our Assam estate, established in 1892, cultivates the indigenous Camellia sinensis var. assamica for rich, full-bodied CTC blends.',
                'altitude': '200 ft',
                'region': 'Assam',
                'map_latitude': 26.7509,
                'map_longitude': 94.2037,
                'display_order': 2,
                'farmers': [
                    {'name': 'Biren Gogoi', 'generation': '3rd Generation Master Blender', 'bio': 'Biren can identify 47 distinct flavour notes by nose alone. His blends have won the Golden Leaf Award three times.', 'quote': 'Every cup of Assam carries the strength of the Brahmaputra.'},
                ],
            },
            {
                'name': 'Nilgiri Blue Mountain',
                'tagline': 'Fragrant Southern Highlands',
                'description': 'In the Blue Mountains of Tamil Nadu, our Nilgiri estate sits at 5,500 feet surrounded by eucalyptus forests. The result: a brisk, aromatic tea with subtle citrus notes — India\'s best-kept secret.',
                'altitude': '5,500 ft',
                'region': 'Tamil Nadu',
                'map_latitude': 11.4064,
                'map_longitude': 76.6932,
                'display_order': 3,
                'farmers': [
                    {'name': 'Kavitha Rajan', 'generation': '2nd Generation Estate Manager', 'bio': 'Kavitha pioneered organic certification for the entire estate in 2019, making it South India\'s first fully organic tea garden.', 'quote': 'When we respect the soil, the leaf respects us back.'},
                ],
            },
        ]

        for estate_data in estates_data:
            farmers_data = estate_data.pop('farmers', [])
            estate, _ = Estate.objects.get_or_create(name=estate_data['name'], defaults=estate_data)
            for farmer_data in farmers_data:
                Farmer.objects.get_or_create(name=farmer_data['name'], estate=estate, defaults=farmer_data)

        self.stdout.write(f'  ✓ {len(estates_data)} estates with farmers created')

    def _seed_blog_posts(self):
        posts = [
            {
                'title': 'The Lost Recipe of Lucknowi Irani Chai',
                'slug': 'lost-recipe-lucknowi-irani-chai',
                'category': 'history',
                'excerpt': 'In the narrow lanes of Chowk, a 200-year-old recipe was nearly lost to time. This is the story of how we found it — written on the back of a Mughal-era ledger.',
                'body': 'The year was 1823. In a cramped kitchen behind the Asafi Imambara in Lucknow, a man named Mirza Haider was experimenting with Iranian saffron and Indian spices...\n\nAfter decades of obscurity, this recipe was rediscovered in 2024 when a Heritage Brews researcher stumbled upon the original manuscript during a renovation of the old Chowk market.\n\nThe blend combines three types of saffron, slow-roasted cardamom, and a technique of double-brewing that produces a cup unlike anything else in the world.\n\nToday, our Zaffrani Masala Chai is directly inspired by Mirza Haider\'s original notes, adapted for the modern palate while preserving every ounce of its 200-year-old soul.',
                'author_name': 'Priya Mathur',
                'read_time': 8,
                'is_featured': True,
            },
            {
                'title': 'The Science of the Perfect Chai',
                'slug': 'science-perfect-chai',
                'category': 'guide',
                'excerpt': 'Temperature, timing, and the ratio of milk to water — why your grandmother\'s chai tasted better than anything from a café.',
                'body': 'The perfect cup of masala chai is a chemical symphony. The tannins in black tea extract at exactly 90°C, the essential oils in cardamom release at 85°C, and ginger\'s gingerol compound requires at least 3 minutes of simmering...\n\nThe golden ratio as practiced in Heritage Brews kitchens: 1 part tea to 2 parts water to 1 part full-fat milk. Boil the water first, add spices, simmer 3 minutes, add tea leaves, steep 2 minutes, then add milk and bring to a single boil.\n\nNever boil tea leaves directly — it releases excess tannins, creating bitterness. And always use loose leaf over teabags.',
                'author_name': 'Dr. Arun Verma',
                'read_time': 6,
                'is_featured': False,
            },
            {
                'title': 'Monsoon Malabar: How Rain Makes Coffee',
                'slug': 'monsoon-malabar-rain-coffee',
                'category': 'origin',
                'excerpt': 'Every June, warehouses on the Malabar coast open their doors to the monsoon winds. What happens next transforms green coffee beans into liquid gold.',
                'body': 'The Monsoon Malabar process is one of coffee\'s greatest accidents. In the 18th century, raw coffee beans shipped from India to Europe in wooden hulls would absorb moisture during the 6-month sea voyage, swelling and losing their acidity...\n\nToday, we replicate this process deliberately. Green beans are spread on open warehouse floors along the Malabar coast and exposed to monsoon winds for 12-16 weeks. The beans swell to nearly double their size, turning from green to a pale gold.\n\nThe result: a heavy-bodied, low-acid cup with notes of dark chocolate, earth, and spice — unlike any other coffee on Earth.',
                'author_name': 'Heritage Brews Editorial',
                'read_time': 7,
                'is_featured': True,
            },
        ]

        for post_data in posts:
            BlogPost.objects.get_or_create(slug=post_data['slug'], defaults=post_data)
        self.stdout.write(f'  ✓ {len(posts)} blog posts created')

    def _create_superuser(self):
        if User.objects.filter(username='admin').exists():
            self.stdout.write('  ✓ Superuser already exists')
            return

        admin_password = os.environ.get('DJANGO_ADMIN_PASSWORD')
        if not admin_password:
            if not settings.DEBUG:
                self.stdout.write(
                    self.style.WARNING('  ! Skipped superuser creation: set DJANGO_ADMIN_PASSWORD in production.')
                )
                return
            admin_password = 'heritage2026'

        User.objects.create_superuser(
            username='admin',
            email=os.environ.get('DJANGO_ADMIN_EMAIL', 'admin@heritagebrews.in'),
            password=admin_password,
            first_name='Heritage',
            last_name='Admin',
        )
        self.stdout.write('  ✓ Superuser created (username: admin)')
