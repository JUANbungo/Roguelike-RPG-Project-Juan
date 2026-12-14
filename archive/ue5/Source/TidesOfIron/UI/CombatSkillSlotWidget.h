#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "GameplayTagContainer.h"
#include "CombatSkillSlotWidget.generated.h"

class UAbilitySystemComponent;
class ULineagePlannerComponent;
class UButton;
class UImage;
class UProgressBar;
class UTextBlock;
class UTexture2D;
class UWidgetAnimation;
struct FOnAttributeChangeData;

UENUM(BlueprintType)
enum class EWeaponAffinityMatch : uint8
{
	Native,
	RegionalCousin,
	CrossDiscipline,
	ForeignHeretical
};

USTRUCT(BlueprintType)
struct FSkillSlotRuntimeData
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat|Skill")
	FGameplayTag NativeWeaponTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat|Skill")
	FGameplayTag RequiredThresholdStatTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Combat|Skill")
	float RequiredThresholdValue = 0.0f;
};

UCLASS()
class TIDESOFIRON_API UCombatSkillSlotWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	virtual void NativeConstruct() override;
	virtual void NativeDestruct() override;

	UFUNCTION(BlueprintCallable, Category = "Combat|UI")
	void InitializeSkillSlot(
		UAbilitySystemComponent* InASC,
		ULineagePlannerComponent* InLineageComp,
		const FSkillSlotRuntimeData& InSlotData,
		UTexture2D* InSkillIcon);

	UFUNCTION()
	void HandleActiveWeaponSwapped(FGameplayTag NewActiveWeaponTag, FGameplayTag HolsteredWeaponTag);

	UFUNCTION()
	void OnTrackedAttributeChanged(const FOnAttributeChangeData& Data);

	void UpdateCooldownDisplay(int32 RemainingTurns, int32 MaxTurns);

protected:
	void RefreshWeaponCompatibilityVisuals(const FGameplayTag& ActiveWeaponTag);
	void RefreshThresholdProcState();

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UButton> Button_CastSkill;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UImage> Image_SkillIcon;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UImage> Image_AffinityBorder;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UProgressBar> ProgressBar_CooldownRadial;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UTextBlock> Text_CooldownTurns;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UTextBlock> Text_PenaltyCooldownTag;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UImage> Image_ThresholdProcGlow;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UImage> Image_ThresholdChevron;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|UI|Colors")
	FLinearColor Color_Native = FLinearColor(0.12f, 0.78f, 0.45f, 1.0f);

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|UI|Colors")
	FLinearColor Color_RegionalCousin = FLinearColor(0.92f, 0.72f, 0.18f, 1.0f);

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|UI|Colors")
	FLinearColor Color_CrossDiscipline = FLinearColor(0.95f, 0.45f, 0.10f, 1.0f);

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Combat|UI|Colors")
	FLinearColor Color_ForeignHeretical = FLinearColor(0.68f, 0.15f, 0.85f, 1.0f);

private:
	TWeakObjectPtr<UAbilitySystemComponent> CachedASC;
	TWeakObjectPtr<ULineagePlannerComponent> CachedLineageComp;
	FSkillSlotRuntimeData SlotData;
	FGameplayTag CurrentDrawnWeaponTag;
	EWeaponAffinityMatch CurrentAffinityState = EWeaponAffinityMatch::Native;
};
