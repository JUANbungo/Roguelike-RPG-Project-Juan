// EnemyIntentStatusWidget.h
#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "GameplayTagContainer.h"
#include "EnemyIntentStatusWidget.generated.h"

class UImage;
class UTextBlock;
class UProgressBar;
class UHorizontalBox;

USTRUCT(BlueprintType)
struct FEnemyTurnIntent
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	FGameplayTag IntentTypeTag; // e.g., Intent.Attack.Melee, Intent.Hex.Curse

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	int32 PredictedDamage = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	FGameplayTag IncomingElementTag;
};

UCLASS()
class TIDESOFIRON_API UEnemyIntentStatusWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Enemy|UI")
	void UpdateEnemyVitals(float CurrentHP, float MaxHP, float CurrentArmor, float MaxArmor);

	UFUNCTION(BlueprintCallable, Category = "Enemy|UI")
	void SetNextTurnIntent(const FEnemyTurnIntent& NewIntent, UTexture2D* IntentIcon);

	/** Highlights combo opportunity when enemy is Soaked/Cursed and player holds matching element */
	UFUNCTION(BlueprintCallable, Category = "Enemy|UI")
	void RefreshComboReactionIndicator(const FGameplayTagContainer& ActiveEnemyStatuses, const FGameplayTag& PlayerWeaponElement);

protected:
	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UImage> Image_IntentIcon;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UTextBlock> Text_IntentDamage;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UProgressBar> ProgressBar_EnemyHP;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UProgressBar> ProgressBar_ArmorBreakGauge;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UHorizontalBox> HorizontalBox_StatusStacks;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UImage> Image_ComboReadyBanner;
};
