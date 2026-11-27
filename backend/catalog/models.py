from django.db import models
from django.utils.text import slugify


def _unique_slug(instance, raw_text):
    base = (slugify(raw_text) or 'item')[:42]
    slug = base
    counter = 1
    model_cls = instance.__class__
    while model_cls.objects.filter(slug=slug).exclude(pk=instance.pk).exists():
        suffix = f'-{counter}'
        slug = f'{base[:50 - len(suffix)]}{suffix}'
        counter += 1
    return slug


class Category(models.Model):
    """Product categories: Heritage Teas, Shade-Grown Coffees, Snacks, Sweets"""
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField(blank=True, default='')
    icon = models.CharField(max_length=50, blank=True, default='eco')
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    """Individual menu items — teas, coffees, snacks, sweets."""
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='products')
    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField()
    price = models.DecimalField(max_digits=8, decimal_places=2)
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    image_url = models.URLField(blank=True, default='')

    stock_quantity = models.PositiveIntegerField(default=10)
    is_available = models.BooleanField(default=True, db_index=True)
    is_featured = models.BooleanField(default=False, db_index=True)
    origin = models.CharField(max_length=100, blank=True, default='', db_index=True)
    tags = models.JSONField(default=list, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['category__display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} — ₹{self.price}'

    @property
    def display_image(self):
        if self.image:
            return self.image.url
        return self.image_url


class SommelierCuration(models.Model):
    """Sommelier curated boxes: Silver, Shahi Brass (One-time purchase)."""
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True, blank=True)
    tagline = models.CharField(max_length=200, blank=True, default='')
    price = models.DecimalField(max_digits=8, decimal_places=2)
    features = models.JSONField(default=list)
    icon = models.CharField(max_length=50, default='workspace_premium')
    badge_text = models.CharField(max_length=50, blank=True, default='')
    stock_quantity = models.PositiveIntegerField(default=10)
    image = models.ImageField(upload_to='curations/', blank=True, null=True)
    image_url = models.URLField(blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ['price']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} — ₹{self.price}'

    @property
    def display_image(self):
        if self.image:
            return self.image.url
        return self.image_url


class GiftHamper(models.Model):
    """Curated gift boxes for festivals and occasions."""
    OCCASION_CHOICES = [
        ('diwali', 'Diwali'),
        ('anniversary', 'Anniversary'),
        ('corporate', 'Corporate'),
        ('wedding', 'Wedding'),
        ('birthday', 'Birthday'),
        ('general', 'General'),
    ]

    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField()
    price = models.DecimalField(max_digits=8, decimal_places=2)
    image = models.ImageField(upload_to='hampers/', blank=True, null=True)
    image_url = models.URLField(blank=True, default='')
    occasion = models.CharField(max_length=20, choices=OCCASION_CHOICES, default='general')
    contents = models.JSONField(default=list)
    is_limited = models.BooleanField(default=False)
    badge_text = models.CharField(max_length=50, blank=True, default='')
    stock_quantity = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True, db_index=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['price']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = _unique_slug(self, self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} — ₹{self.price}'

    @property
    def display_image(self):
        if self.image:
            return self.image.url
        return self.image_url
