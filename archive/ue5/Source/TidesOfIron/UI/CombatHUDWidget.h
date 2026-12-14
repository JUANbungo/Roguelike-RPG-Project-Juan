#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "GameplayTagContainer.h"
#include "CombatHUDWidget.generated.h"

class UBacklashRiskWidget;
class UEnemyIntentStatusWidget;
class ULineagePlannerComponent;
struct FEnemyTurnIntent;

UCLASS()
class TIDESOFIRON_API UCombatHUDWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Combat|Setup")
	bool BindCombatUI(ULineagePlannerComponent* Planner, const FGameplayTag& ReferenceSkillTag);

	UFUNCTION(BlueprintCallable, Category = "Combat|Setup")
	bool BindCombatUIFromWorld(const FGameplayTag& ReferenceSkillTag);

	UFUNCTION(BlueprintCallable, Category = "Combat|Enemy")
	void UpdateEnemyIntent(float CurrentHP, float MaxHP, float CurrentArmor, float MaxArmor, const FEnemyTurnIntent& Intent, UTexture2D* IntentIcon);

	UFUNCTION(BlueprintCallable, Category = "Combat|Enemy")
	void RefreshComboReaction(const FGameplayTagContainer& ActiveEnemyStatuses, const FGameplayTag& PlayerWeaponElement);

protected:
	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UBacklashRiskWidget> BacklashRisk;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UEnemyIntentStatusWidget> EnemyIntent;
};
