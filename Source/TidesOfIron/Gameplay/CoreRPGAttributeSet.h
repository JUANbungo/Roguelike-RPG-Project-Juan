#pragma once

#include "CoreMinimal.h"
#include "AttributeSet.h"
#include "AbilitySystemComponent.h"
#include "GameplayEffectExtension.h"
#include "CoreRPGAttributeSet.generated.h"

#define ATTRIBUTE_ACCESSORS(ClassName, PropertyName) \
	GAMEPLAYATTRIBUTE_PROPERTY_GETTER(ClassName, PropertyName) \
	GAMEPLAYATTRIBUTE_VALUE_GETTER(PropertyName) \
	GAMEPLAYATTRIBUTE_VALUE_SETTER(PropertyName) \
	GAMEPLAYATTRIBUTE_VALUE_INITTER(PropertyName)

UCLASS()
class TIDESOFIRON_API UCoreRPGAttributeSet : public UAttributeSet
{
	GENERATED_BODY()

public:
	UPROPERTY(BlueprintReadOnly, Category = "Core|Primary")
	FGameplayAttributeData Strength;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Strength)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Primary")
	FGameplayAttributeData Agility;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Agility)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Primary")
	FGameplayAttributeData Spirit;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Spirit)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Primary")
	FGameplayAttributeData Resolve;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Resolve)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Vitals")
	FGameplayAttributeData Health;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Health)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Vitals")
	FGameplayAttributeData MaxHealth;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, MaxHealth)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Vitals")
	FGameplayAttributeData Aether;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Aether)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Vitals")
	FGameplayAttributeData MaxAether;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, MaxAether)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Vitals")
	FGameplayAttributeData Heat;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, Heat)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Vitals")
	FGameplayAttributeData MaxHeat;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, MaxHeat)

	UPROPERTY(BlueprintReadOnly, Category = "Core|Meta")
	FGameplayAttributeData ThresholdPotency;
	ATTRIBUTE_ACCESSORS(UCoreRPGAttributeSet, ThresholdPotency)
};
