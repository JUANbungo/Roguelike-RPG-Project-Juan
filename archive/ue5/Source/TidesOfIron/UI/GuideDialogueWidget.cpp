#include "UI/GuideDialogueWidget.h"
#include "Components/Image.h"
#include "Components/RichTextBlock.h"
#include "Components/Border.h"
#include "Engine/DataTable.h"
#include "Settings/TidesGameUserSettings.h"

void UGuideDialogueWidget::BindToLineagePlanner(ULineagePlannerComponent* InLineageComp)
{
	CachedLineageComp = InLineageComp;
	if (CachedLineageComp.IsValid())
	{
		CachedLineageComp->OnGuideDialogueTriggered.RemoveDynamic(this, &UGuideDialogueWidget::HandleGuideDialogueTriggered);
		CachedLineageComp->OnGuideDialogueTriggered.AddDynamic(this, &UGuideDialogueWidget::HandleGuideDialogueTriggered);
	}
}

void UGuideDialogueWidget::NativeDestruct()
{
	if (CachedLineageComp.IsValid())
	{
		CachedLineageComp->OnGuideDialogueTriggered.RemoveDynamic(this, &UGuideDialogueWidget::HandleGuideDialogueTriggered);
	}
	Super::NativeDestruct();
}

void UGuideDialogueWidget::HandleGuideDialogueTriggered(
	FName TriggerID,
	EGuideStaffReaction StaffReaction,
	FGameplayTag OffendingWeaponTag)
{
	// 1. Update Skull Staff glow tint based on reaction state
	if (Image_SkullStaffGlowOverlay)
	{
		switch (StaffReaction)
		{
		case EGuideStaffReaction::VioletWarning:
			Image_SkullStaffGlowOverlay->SetVisibility(ESlateVisibility::HitTestInvisible);
			Image_SkullStaffGlowOverlay->SetColorAndOpacity(FLinearColor(0.75f, 0.12f, 0.90f, 0.85f));
			break;
		case EGuideStaffReaction::EmberGlow:
			Image_SkullStaffGlowOverlay->SetVisibility(ESlateVisibility::HitTestInvisible);
			Image_SkullStaffGlowOverlay->SetColorAndOpacity(FLinearColor(0.95f, 0.55f, 0.12f, 0.75f));
			break;
		default:
			Image_SkullStaffGlowOverlay->SetVisibility(ESlateVisibility::Collapsed);
			break;
		}
	}

	if (Anim_StaffPulse)
	{
		PlayAnimation(Anim_StaffPulse);
	}

	// 2. Respect the player's Subtitles ON/OFF option from TidesGameUserSettings
	bool bShowSubtitles = true;
	if (const UTidesGameUserSettings* Settings = UTidesGameUserSettings::GetTidesGameUserSettings())
	{
		bShowSubtitles = Settings->bSubtitlesEnabled;
	}

	if (Border_SubtitleBox)
	{
		Border_SubtitleBox->SetVisibility(bShowSubtitles ? ESlateVisibility::HitTestInvisible : ESlateVisibility::Collapsed);
	}

	// 3. Lookup localized dialogue row from DT_GuideDialogue
	if (bShowSubtitles && GuideDialogueTable && RichText_GuideDialogue)
	{
		if (const FGuideDialogueRow* Row = GuideDialogueTable->FindRow<FGuideDialogueRow>(TriggerID, TEXT("GuideDialogueLookup")))
		{
			RichText_GuideDialogue->SetText(Row->DialogueText);
		}
	}
}
