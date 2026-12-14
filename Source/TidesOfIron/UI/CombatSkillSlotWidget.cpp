#include "UI/CombatSkillSlotWidget.h"

#include "Components/Image.h"
#include "Components/TextBlock.h"
#include "Components/ProgressBar.h"
#include "Components/Button.h"
#include "AbilitySystemComponent.h"
#include "Gameplay/LineagePlannerComponent.h"
#include "Gameplay/CoreRPGAttributeSet.h"

void UCombatSkillSlotWidget::NativeConstruct()
{
	Super::NativeConstruct();

	if (Text_PenaltyCooldownTag) Text_PenaltyCooldownTag->SetVisibility(ESlateVisibility::Collapsed);
	if (Image_ThresholdProcGlow) Image_ThresholdProcGlow->SetVisibility(ESlateVisibility::Collapsed);
	if (Image_ThresholdChevron) Image_ThresholdChevron->SetVisibility(ESlateVisibility::Collapsed);
}

void UCombatSkillSlotWidget::NativeDestruct()
{
	if (CachedLineageComp.IsValid())
	{
		CachedLineageComp->OnActiveWeaponSwapped.RemoveDynamic(this, &UCombatSkillSlotWidget::HandleActiveWeaponSwapped);
	}

	Super::NativeDestruct();
}

void UCombatSkillSlotWidget::InitializeSkillSlot(UAbilitySystemComponent* InASC,
	ULineagePlannerComponent* InLineageComp,
	const FSkillSlotRuntimeData& InSlotData,
	UTexture2D* InSkillIcon)
{
	CachedASC = InASC;
	CachedLineageComp = InLineageComp;
	SlotData = InSlotData;

	if (Image_SkillIcon && InSkillIcon) Image_SkillIcon->SetBrushFromTexture(InSkillIcon);

	if (CachedLineageComp.IsValid())
	{
		CachedLineageComp->OnActiveWeaponSwapped.RemoveDynamic(this, &UCombatSkillSlotWidget::HandleActiveWeaponSwapped);
		CachedLineageComp->OnActiveWeaponSwapped.AddDynamic(this, &UCombatSkillSlotWidget::HandleActiveWeaponSwapped);
		CurrentDrawnWeaponTag = CachedLineageComp->GetActiveWeaponTag();
		RefreshWeaponCompatibilityVisuals(CurrentDrawnWeaponTag);
	}

	if (CachedASC.IsValid())
	{
		auto BindAttr = [this](const FGameplayAttribute& Attr)
		{
			CachedASC->GetGameplayAttributeValueChangeDelegate(Attr).AddUObject(
				this, &UCombatSkillSlotWidget::OnTrackedAttributeChanged);
		};
		BindAttr(UCoreRPGAttributeSet::GetMightAttribute());
		BindAttr(UCoreRPGAttributeSet::GetAgilityAttribute());
		BindAttr(UCoreRPGAttributeSet::GetSpiritAttribute());
		BindAttr(UCoreRPGAttributeSet::GetResolveAttribute());
		BindAttr(UCoreRPGAttributeSet::GetSpiritMomentumAttribute());
		BindAttr(UCoreRPGAttributeSet::GetSteamHeatAttribute());
		RefreshThresholdProcState();
	}
}

void UCombatSkillSlotWidget::HandleActiveWeaponSwapped(FGameplayTag NewActiveWeaponTag, FGameplayTag HolsteredWeaponTag)
{
	CurrentDrawnWeaponTag = NewActiveWeaponTag;
	RefreshWeaponCompatibilityVisuals(CurrentDrawnWeaponTag);
	RefreshThresholdProcState();
}

void UCombatSkillSlotWidget::RefreshWeaponCompatibilityVisuals(const FGameplayTag& ActiveWeaponTag)
{
	if (!CachedLineageComp.IsValid() || !Image_AffinityBorder || !Text_PenaltyCooldownTag) return;

	const FWeaponPenaltyModifiers PenaltyInfo = CachedLineageComp->EvaluateWeaponCompatibility(
		SlotData.NativeWeaponTag, ActiveWeaponTag);
	CurrentAffinityState = PenaltyInfo.AffinityTier;

	switch (CurrentAffinityState)
	{
	case EWeaponAffinityMatch::Native:           Image_AffinityBorder->SetColorAndOpacity(Color_Native); break;
	case EWeaponAffinityMatch::RegionalCousin:   Image_AffinityBorder->SetColorAndOpacity(Color_RegionalCousin); break;
	case EWeaponAffinityMatch::CrossDiscipline:  Image_AffinityBorder->SetColorAndOpacity(Color_CrossDiscipline); break;
	case EWeaponAffinityMatch::ForeignHeretical: Image_AffinityBorder->SetColorAndOpacity(Color_ForeignHeretical); break;
	}

	if (PenaltyInfo.ExtraCooldown > 0)
	{
		Text_PenaltyCooldownTag->SetVisibility(ESlateVisibility::HitTestInvisible);
		Text_PenaltyCooldownTag->SetText(
			FText::Format(NSLOCTEXT("CombatUI", "PenaltyCD", "+{0} CD"), FText::AsNumber(PenaltyInfo.ExtraCooldown)));

		const FLinearColor BadgeColor = (CurrentAffinityState == EWeaponAffinityMatch::ForeignHeretical)
			? FLinearColor(0.95f, 0.15f, 0.25f, 1.0f)
			: FLinearColor(0.98f, 0.55f, 0.12f, 1.0f);
		Text_PenaltyCooldownTag->SetColorAndOpacity(FSlateColor(BadgeColor));
	}
	else
	{
		Text_PenaltyCooldownTag->SetVisibility(ESlateVisibility::Collapsed);
	}
}

void UCombatSkillSlotWidget::OnTrackedAttributeChanged(const FOnAttributeChangeData& Data)
{
	RefreshThresholdProcState();
}

void UCombatSkillSlotWidget::RefreshThresholdProcState()
{
	if (!CachedASC.IsValid() || !Image_ThresholdProcGlow) return;

	const bool bThresholdsSuppressed =
		(CurrentAffinityState == EWeaponAffinityMatch::CrossDiscipline ||
		 CurrentAffinityState == EWeaponAffinityMatch::ForeignHeretical);

	if (bThresholdsSuppressed || !SlotData.RequiredThresholdStatTag.IsValid())
	{
		Image_ThresholdProcGlow->SetVisibility(ESlateVisibility::Collapsed);
		if (Image_ThresholdChevron) Image_ThresholdChevron->SetVisibility(ESlateVisibility::Collapsed);
		return;
	}

	float CurrentStatValue = 0.0f;
	if (SlotData.RequiredThresholdStatTag.MatchesTagExact(FGameplayTag::RequestGameplayTag("Stat.Might")))
		CurrentStatValue = CachedASC->GetNumericAttribute(UCoreRPGAttributeSet::GetMightAttribute());
	else if (SlotData.RequiredThresholdStatTag.MatchesTagExact(FGameplayTag::RequestGameplayTag("Stat.Agility")))
		CurrentStatValue = CachedASC->GetNumericAttribute(UCoreRPGAttributeSet::GetAgilityAttribute());
	else if (SlotData.RequiredThresholdStatTag.MatchesTagExact(FGameplayTag::RequestGameplayTag("Stat.Spirit")))
		CurrentStatValue = CachedASC->GetNumericAttribute(UCoreRPGAttributeSet::GetSpiritAttribute());
	else if (SlotData.RequiredThresholdStatTag.MatchesTagExact(FGameplayTag::RequestGameplayTag("Stat.Resolve")))
		CurrentStatValue = CachedASC->GetNumericAttribute(UCoreRPGAttributeSet::GetResolveAttribute());

	const ESlateVisibility TargetVis = (CurrentStatValue >= SlotData.RequiredThresholdValue)
		? ESlateVisibility::HitTestInvisible : ESlateVisibility::Collapsed;
	Image_ThresholdProcGlow->SetVisibility(TargetVis);
	if (Image_ThresholdChevron) Image_ThresholdChevron->SetVisibility(TargetVis);
}

void UCombatSkillSlotWidget::UpdateCooldownDisplay(int32 RemainingTurns, int32 MaxTurns)
{
	if (!ProgressBar_CooldownRadial || !Text_CooldownTurns) return;

	if (RemainingTurns > 0 && MaxTurns > 0)
	{
		ProgressBar_CooldownRadial->SetVisibility(ESlateVisibility::HitTestInvisible);
		ProgressBar_CooldownRadial->SetPercent(static_cast<float>(RemainingTurns) / static_cast<float>(MaxTurns));
		Text_CooldownTurns->SetVisibility(ESlateVisibility::HitTestInvisible);
		Text_CooldownTurns->SetText(FText::AsNumber(RemainingTurns));
		if (Button_CastSkill) Button_CastSkill->SetIsEnabled(false);
	}
	else
	{
		ProgressBar_CooldownRadial->SetVisibility(ESlateVisibility::Collapsed);
		Text_CooldownTurns->SetVisibility(ESlateVisibility::Collapsed);
		if (Button_CastSkill) Button_CastSkill->SetIsEnabled(true);
	}
}
