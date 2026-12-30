<?php declare(strict_types=1);

namespace Loki\AdminProduct\ViewModel;

use Magento\Catalog\Model\Config\Source\Product\Options\Type;
use Magento\Framework\View\Element\Block\ArgumentInterface;

class CustomOptions implements ArgumentInterface
{
    private const VALUE_TYPES = ['drop_down', 'radio', 'checkbox', 'multiple'];

    public function __construct(
        private readonly Type $optionTypes,
    ) {
    }

    /**
     * @return array<int, array{label: string, options: array<int, array{value: string, label: string}>}>
     */
    public function getTypeGroups(): array
    {
        $groups = [];
        foreach ($this->optionTypes->toOptionArray() as $group) {
            if (!is_array($group['value'] ?? null)) {
                continue;
            }

            $options = [];
            foreach ($group['value'] as $option) {
                $options[] = ['value' => (string)$option['value'], 'label' => (string)$option['label']];
            }

            $groups[] = ['label' => (string)$group['label'], 'options' => $options];
        }

        return $groups;
    }

    /**
     * @return string[] Option types that have their own values
     */
    public function getValueTypes(): array
    {
        return self::VALUE_TYPES;
    }
}
