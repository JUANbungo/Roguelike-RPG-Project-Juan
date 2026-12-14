#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "GameplayTagContainer.h"
#include "CombatSkillSlotWidget.generated.h"

UENUM(BlueprintType)
enum class EWeaponAffinityMatch : uint8
{
	Native,
	RegionalCousin,
	CrossDiscipline,
	ForeignHeretical
};

UCLASS(Abstract)
class TIDESOFIRON_API UCombatSkillSlotWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat|Skill")
	FGameplayTag SkillNativeWeaponTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat|Skill")
	FGameplayTag EquippedWeaponTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat|Skill")
	EWeaponAffinityMatch LastAffinity = EWeaponAffinityMatch::Native;
};
