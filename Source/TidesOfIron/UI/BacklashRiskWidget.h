#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "GameplayTagContainer.h"
#include "BacklashRiskWidget.generated.h"

class UProgressBar;
class UTextBlock;
class UImage;
class ULineagePlannerComponent;

UCLASS()
class TIDESOFIRON_API UBacklashRiskWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Combat|UI")
	void BindToLineageComponent(ULineagePlannerComponent* InLineageComp, const FGameplayTag& PrimarySlotNativeTag);

	UFUNCTION()
	void OnWeaponSwapped(FGameplayTag NewActiveWeaponTag, FGameplayTag HolsteredWeaponTag);

	UFUNCTION()
	void OnBacklashProc(float SelfDamageDealt, FName CorruptedEffectID);

protected:
	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UProgressBar> ProgressBar_BacklashMeter;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UTextBlock> Text_BacklashPercent;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UTextBlock> Text_CorruptionStatus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UImage> Image_BacklashSkullIcon;

	UPROPERTY(Transient, meta = (BindWidgetAnimOptional))
	TObjectPtr<UWidgetAnimation> Anim_BacklashFlash;

private:
	TWeakObjectPtr<ULineagePlannerComponent> CachedLineageComp;
	FGameplayTag ReferenceSkillTag;
};
