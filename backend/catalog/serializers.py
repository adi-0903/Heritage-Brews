from decimal import Decimal
from django.core.validators import MinValueValidator
from rest_framework import serializers
from .models import Category, Product, SommelierCuration, GiftHamper


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'description', 'price', 'image',
            'category', 'category_name', 'is_available', 'is_featured',
            'origin', 'tags', 'stock_quantity',
        ]

    def get_image(self, obj):
        return obj.display_image


class ProductDetailSerializer(serializers.ModelSerializer):
    category = serializers.StringRelatedField()
    image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = '__all__'

    def get_image(self, obj):
        return obj.display_image


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()
    products = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'icon', 'display_order', 'product_count', 'products']

    def _get_available_products(self, obj):
        # Use prefetched cache when available to eliminate N+1 queries
        if hasattr(obj, '_prefetched_objects_cache') and 'products' in obj._prefetched_objects_cache:
            return [p for p in obj.products.all() if p.is_available]
        return list(obj.products.filter(is_available=True).select_related('category'))

    def get_product_count(self, obj):
        return len(self._get_available_products(obj))

    def get_products(self, obj):
        return ProductListSerializer(self._get_available_products(obj), many=True).data


class SommelierCurationSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = SommelierCuration
        fields = '__all__'

    def get_image(self, obj):
        return obj.display_image


class GiftHamperListSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = GiftHamper
        fields = [
            'id', 'name', 'slug', 'description', 'price', 'image',
            'occasion', 'contents', 'is_limited', 'badge_text',
            'stock_quantity', 'is_active',
        ]

    def get_image(self, obj):
        return obj.display_image


class GiftHamperDetailSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = GiftHamper
        fields = '__all__'

    def get_image(self, obj):
        return obj.display_image


class AdminProductUpdateSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal('0.00'))], required=False)

    class Meta:
        model = Product
        fields = ['price', 'stock_quantity', 'is_available']


class AdminCurationUpdateSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal('0.00'))], required=False)

    class Meta:
        model = SommelierCuration
        fields = ['price', 'stock_quantity', 'is_active']


class AdminHamperUpdateSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal('0.00'))], required=False)

    class Meta:
        model = GiftHamper
        fields = ['price', 'stock_quantity', 'is_active']


def _validate_image_source(value):
    val = (value or '').strip()
    if not val:
        return ''
    if val.startswith(('/images/', '/media/', 'http://', 'https://')):
        return val
    raise serializers.ValidationError('Enter a valid URL (http/https) or local /images/ path.')


class DefaultTrueBooleanField(serializers.BooleanField):
    """Preserve True default when field is omitted in multipart QueryDict uploads."""
    def get_value(self, dictionary):
        if self.field_name not in dictionary:
            return True
        return super().get_value(dictionary)


class AdminProductCreateSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal('0.00'))])
    image_url = serializers.CharField(required=False, allow_blank=True, max_length=200, validators=[_validate_image_source])
    is_available = DefaultTrueBooleanField(required=False, default=True)

    class Meta:
        model = Product
        fields = [
            'id', 'slug', 'category', 'name', 'description', 'price',
            'image', 'image_url', 'stock_quantity', 'is_available',
            'is_featured', 'origin',
        ]
        read_only_fields = ['id', 'slug']


class AdminCurationCreateSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal('0.00'))])
    image_url = serializers.CharField(required=False, allow_blank=True, max_length=200, validators=[_validate_image_source])
    is_active = DefaultTrueBooleanField(required=False, default=True)

    class Meta:
        model = SommelierCuration
        fields = [
            'id', 'slug', 'name', 'price', 'image', 'image_url',
            'stock_quantity', 'is_active', 'badge_text',
            'features', 'tagline',
        ]
        read_only_fields = ['id', 'slug']


class AdminHamperCreateSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=8, decimal_places=2, validators=[MinValueValidator(Decimal('0.00'))])
    image_url = serializers.CharField(required=False, allow_blank=True, max_length=200, validators=[_validate_image_source])
    is_active = DefaultTrueBooleanField(required=False, default=True)

    class Meta:
        model = GiftHamper
        fields = [
            'id', 'slug', 'name', 'description', 'price', 'image', 'image_url',
            'occasion', 'contents', 'is_limited',
            'badge_text', 'stock_quantity', 'is_active',
        ]
        read_only_fields = ['id', 'slug']
