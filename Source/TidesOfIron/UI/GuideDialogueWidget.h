#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "Engine/DataTable.h"
#include "Gameplay/LineagePlannerComponent.h"
#include "GuideDialogueWidget.generated.h"

class UImage;
class URichTextBlock;
class UBorder;
class UDataTable;

USTRUCT(BlueprintType)
struct FGuideDialogueRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	FText DialogueText;

	UPROPERTY(EditAnywhere, BlueprintReadWrite)
	EGuideStaffReaction DefaultReaction = EGuideStaffReaction::Idle;
};

UCLASS()
class TIDESOFIRON_API UGuideDialogueWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Guide|UI")
	void BindToLineagePlanner(ULineagePlannerComponent* InLineageComp);

	UFUNCTION()
	void HandleGuideDialogueTriggered(
		FName TriggerID,
		EGuideStaffReaction StaffReaction,
		FGameplayTag OffendingWeaponTag
	);

protected:
	virtual void NativeDestruct() override;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UImage> Image_JuanBungoPortrait;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UImage> Image_SkullStaffGlowOverlay;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<UBorder> Border_SubtitleBox;

	UPROPERTY(meta = (BindWidget))
	TObjectPtr<URichTextBlock> RichText_GuideDialogue;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Guide|Data")
	TObjectPtr<UDataTable> GuideDialogueTable;

	UPROPERTY(Transient, meta = (BindWidgetAnimOptional))
	TObjectPtr<UWidgetAnimation> Anim_StaffPulse;

private:
	TWeakObjectPtr<ULineagePlannerComponent> CachedLineageComp;
};
