<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use UnexpectedValueException;

class MuliaSitePlanClient
{
    /**
     * @return array<int, array{id: int, name: string, starting_price: float}>
     */
    public function properties(): array
    {
        $data = $this->request()
            ->get('/api/v1/siteplans')
            ->throw()
            ->json('data');

        if (! is_array($data)) {
            throw new UnexpectedValueException('Mulia siteplan API returned an invalid property list.');
        }

        foreach ($data as $property) {
            if (
                ! is_array($property)
                || ! is_numeric($property['id'] ?? null)
                || ! is_string($property['name'] ?? null)
                || ! is_numeric($property['starting_price'] ?? null)
            ) {
                throw new UnexpectedValueException('Mulia siteplan API returned an invalid property record.');
            }
        }

        return array_map(
            fn (array $property): array => [
                'id' => (int) $property['id'],
                'name' => $property['name'],
                'starting_price' => (float) $property['starting_price'],
            ],
            array_values($data),
        );
    }

    /**
     * @return array{property_id: int, property_name: string, blocks: array<int, array<string, mixed>>, siteplans: array<int, array<string, mixed>>}
     */
    public function siteplans(int $propertyId): array
    {
        return Cache::remember(
            'mulia-siteplan-feed-'.$propertyId,
            now()->addSeconds(15),
            function () use ($propertyId): array {
                $data = $this->request()
                    ->get('/api/v1/siteplans/'.$propertyId)
                    ->throw()
                    ->json('data');

                if (
                    ! is_array($data)
                    || (int) ($data['property_id'] ?? 0) !== $propertyId
                    || ! is_string($data['property_name'] ?? null)
                    || ! is_array($data['blocks'] ?? null)
                    || ! is_array($data['siteplans'] ?? null)
                    || ! is_array($data['facilities'] ?? [])
                ) {
                    throw new UnexpectedValueException('Mulia siteplan API returned an invalid siteplan feed.');
                }

                foreach ($data['blocks'] as $block) {
                    if (
                        ! is_array($block)
                        || ! is_numeric($block['id'] ?? null)
                        || ! is_string($block['name'] ?? null)
                        || ! is_array($block['lots'] ?? null)
                    ) {
                        throw new UnexpectedValueException('Mulia siteplan API returned an invalid block record.');
                    }

                    foreach ($block['lots'] as $lot) {
                        if (
                            ! is_array($lot)
                            || ! is_numeric($lot['id'] ?? null)
                            || ! is_string($lot['lot_number'] ?? null)
                            || ! is_string($lot['status'] ?? null)
                            || ! is_numeric($lot['price'] ?? null)
                            || ! $this->isOptionalNumber($lot['land_area'] ?? null)
                            || ! $this->isOptionalNumber($lot['building_area'] ?? null)
                            || ! $this->isOptionalNumber($lot['bedrooms'] ?? null)
                            || ! $this->isOptionalNumber($lot['bathrooms'] ?? null)
                        ) {
                            throw new UnexpectedValueException('Mulia siteplan API returned an invalid lot record.');
                        }
                    }
                }

                foreach ($data['facilities'] ?? [] as $facility) {
                    if (
                        ! is_array($facility)
                        || ! is_numeric($facility['id'] ?? null)
                        || ! is_string($facility['name'] ?? null)
                        || ! $this->isOptionalString($facility['description'] ?? null)
                        || ! is_numeric($facility['budget'] ?? null)
                        || ! is_numeric($facility['realization'] ?? null)
                        || ! is_numeric($facility['progress'] ?? null)
                        || ! is_string($facility['status'] ?? null)
                        || ! is_string($facility['status_label'] ?? null)
                    ) {
                        throw new UnexpectedValueException('Mulia siteplan API returned an invalid facility record.');
                    }
                }

                return $data;
            },
        );
    }

    public function updateLot(int $propertyId, int $lotId, array $attributes): void
    {
        $this->request()
            ->put('/api/v1/siteplans/'.$propertyId.'/lots/'.$lotId, $attributes)
            ->throw();

        Cache::forget('mulia-siteplan-feed-'.$propertyId);
    }

    public function updateFacility(int $propertyId, int $facilityId, array $attributes): void
    {
        $this->request()
            ->put('/api/v1/siteplans/'.$propertyId.'/facilities/'.$facilityId, $attributes)
            ->throw();

        Cache::forget('mulia-siteplan-feed-'.$propertyId);
    }

    private function isOptionalNumber(mixed $value): bool
    {
        return $value === null || is_numeric($value);
    }

    private function isOptionalString(mixed $value): bool
    {
        return $value === null || is_string($value);
    }

    public function isConfigured(): bool
    {
        return is_string(config('services.mulia_siteplan.url'))
            && config('services.mulia_siteplan.url') !== ''
            && is_string(config('services.mulia_siteplan.token'))
            && config('services.mulia_siteplan.token') !== '';
    }

    private function request(): PendingRequest
    {
        $url = config('services.mulia_siteplan.url');
        $token = config('services.mulia_siteplan.token');

        if (! is_string($url) || $url === '' || ! is_string($token) || $token === '') {
            throw new RuntimeException('Mulia siteplan API URL and token must be configured.');
        }

        return Http::baseUrl(rtrim($url, '/'))
            ->acceptJson()
            ->withToken($token)
            ->connectTimeout(3)
            ->timeout(8);
    }
}
