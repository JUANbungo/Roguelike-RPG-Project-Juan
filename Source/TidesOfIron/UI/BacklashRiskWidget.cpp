#include "UI/BacklashRiskWidget.h"
#include "Components/ProgressBar.h"
#include "Components/TextBlock.h"
#include "Components/Image.h"
#include "Animation/WidgetAnimation.h"
#include "Gameplay/LineagePlannerComponent.h"

void UBacklashRiskWidget::BindToLineageComponent(ULineagePlannerComponent* InLineageComp, const FGameplayTag& PrimarySlotNativeTag)
{
	if (CachedLineageComp.IsValid())
	{
		CachedLineageComp->OnActiveWeaponSwapped.RemoveDynamic(this, &UBacklashRiskWidget::OnWeaponSwapped);
		CachedLineageComp->OnBacklashTriggered.RemoveDynamic(this, &UBacklashRiskWidget::OnBacklashProc);
	}

	CachedLineageComp = InLineageComp;
	ReferenceSkillTag = PrimarySlotNativeTag;

	if (CachedLineageComp.IsValid())
	{
		CachedLineageComp->OnActiveWeaponSwapped.AddDynamic(this, &UBacklashRiskWidget::OnWeaponSwapped);
		CachedLineageComp->OnBacklashTriggered.AddDynamic(this, &UBacklashRiskWidget::OnBacklashProc);
		OnWeaponSwapped(CachedLineageComp->GetActiveWeaponTag(), CachedLineageComp->GetHolsteredWeaponTag());
	}
}

void UBacklashRiskWidget::OnWeaponSwapped(FGameplayTag NewActiveWeaponTag, FGameplayTag HolsteredWeaponTag)
{
	const FWeaponPenaltyModifiers Penalty = CachedLineageComp.IsValid()
		? CachedLineageComp->EvaluateWeaponCompatibility(ReferenceSkillTag, NewActiveWeaponTag)
		: FWeaponPenaltyModifiers();

	if (ProgressBar_BacklashMeter)
	{
		ProgressBar_BacklashMeter->SetPercent(Penalty.BacklashChance);
	}

	if (Text_BacklashPercent)
	{
		Text_BacklashPercent->SetText(FText::AsPercent(Penalty.BacklashChance));
	}

	if (Text_CorruptionStatus)
	{
		Text_CorruptionStatus->SetText(Penalty.bTriggersCorruptedHybrid
			? NSLOCTEXT("TidesOfIron", "BacklashCorruptionActive", "UNSTABLE HYBRID")
			: FText::GetEmpty());
	}

	if (Image_BacklashSkullIcon)
	{
		Image_BacklashSkullIcon->SetVisibility(Penalty.BacklashChance > 0.0f
			? ESlateVisibility::HitTestInvisible
			: ESlateVisibility::Collapsed);
	}
}

void UBacklashRiskWidget::OnBacklashProc(float SelfDamageDealt, FName CorruptedEffectID)
{
	if (Text_CorruptionStatus)
	{
		Text_CorruptionStatus->SetText(FText::Format(
			NSLOCTEXT("TidesOfIron", "BacklashProcced", "BACKLASH: {0} ({1})"),
			FText::AsNumber(FMath::RoundToInt(SelfDamageDealt)),
			FText::FromName(CorruptedEffectID)));
	}

	if (Anim_BacklashFlash)
	{
		PlayAnimationForward(Anim_BacklashFlash);
	}
}
