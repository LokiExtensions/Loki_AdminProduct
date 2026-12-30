<?php declare(strict_types=1);

namespace Loki\AdminProduct\ViewModel;

use Magento\ConfigurableProduct\Model\ConfigurableAttributeHandler;
use Magento\Framework\View\Element\Block\ArgumentInterface;

class ConfigurableAttributes implements ArgumentInterface
{
    public function __construct(
        private readonly ConfigurableAttributeHandler $attributeHandler,
    ) {
    }

    /**
     * @return array<int, array{
     *     id: string,
     *     code: string,
     *     label: string,
     *     options: array<int, array{value: string, label: string}>
     * }>
     */
    public function getAttributes(): array
    {
        $attributes = [];
        foreach ($this->attributeHandler->getApplicableAttributes() as $attribute) {
            if (false === $this->attributeHandler->isAttributeApplicable($attribute)) {
                continue;
            }

            $options = [];
            foreach ($attribute->getSource()->getAllOptions(false) as $option) {
                $options[] = ['value' => (string)$option['value'], 'label' => (string)$option['label']];
            }

            if (empty($options)) {
                continue;
            }

            $attributes[] = [
                'id' => (string)$attribute->getId(),
                'code' => (string)$attribute->getAttributeCode(),
                'label' => (string)($attribute->getDefaultFrontendLabel() ?: $attribute->getAttributeCode()),
                'options' => $options,
            ];
        }

        return $attributes;
    }
}
