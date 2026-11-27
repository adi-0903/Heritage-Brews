import math
from rest_framework import serializers
from .models import SpiceOption, CustomBlend


class SpiceOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpiceOption
        fields = '__all__'


class CustomBlendSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = CustomBlend
        fields = [
            'id', 'name', 'spice_levels', 'flavor_tags', 'intensity_label',
            'is_public', 'username', 'created_at',
        ]
        read_only_fields = ['id', 'intensity_label', 'username', 'created_at']


class CreateBlendSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomBlend
        fields = ['name', 'spice_levels', 'flavor_tags', 'is_public']

    def validate_spice_levels(self, value):
        if not isinstance(value, dict) or not value:
            raise serializers.ValidationError('spice_levels must be a non-empty JSON object.')
        cleaned = {}
        for key, raw_val in value.items():
            if not isinstance(key, str) or not key.strip():
                raise serializers.ValidationError('Spice keys must be non-empty strings.')
            if isinstance(raw_val, bool):
                raise serializers.ValidationError(f'Spice intensity for "{key}" must be numeric (0-100).')
            try:
                num_val = float(raw_val)
            except (TypeError, ValueError):
                raise serializers.ValidationError(f'Spice intensity for "{key}" must be numeric (0-100).')
            if not math.isfinite(num_val) or num_val < 0 or num_val > 100:
                raise serializers.ValidationError(f'Spice intensity for "{key}" must be between 0 and 100.')
            cleaned[key.strip()] = int(round(num_val))
        return cleaned

    def validate_flavor_tags(self, value):
        if value is None:
            return []
        if not isinstance(value, list) or not all(isinstance(tag, str) for tag in value):
            raise serializers.ValidationError('flavor_tags must be a list of strings.')
        return [tag.strip()[:40] for tag in value if tag.strip()][:10]
