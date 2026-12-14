#include "UI/EnemyIntentStatusWidget.h"
#include "Components/Image.h"
#include "Components/TextBlock.h"
#include "Components/ProgressBar.h"
#include "Components/HorizontalBox.h"

void UEnemyIntentStatusWidget::UpdateEnemyVitals(float CurrentHP, float MaxHP, float CurrentArmor, float MaxArmor)
{
	if (ProgressBar_EnemyHP && MaxHP > 0.0f)
	{
		ProgressBar_EnemyHP->SetPercent(FMath::Clamp(CurrentHP / MaxHP, 0.0f, 1.0f));
	}

	if (ProgressBar_ArmorBreakGauge)
	{
		ProgressBar_ArmorBreakGauge->SetPercent(MaxArmor > 0.0f
			? FMath::Clamp(CurrentArmor / MaxArmor, 0.0f, 1.0f)
			: 0.0f);
	}
}

void UEnemyIntentStatusWidget::SetNextTurnIntent(const FEnemyTurnIntent& NewIntent, UTexture2D* IntentIcon)
{
	if (Image_IntentIcon)
	{
		Image_IntentIcon->SetBrushFromTexture(IntentIcon);
	}

	if (Text_IntentDamage)
	{
		Text_IntentDamage->SetText(FText::AsNumber(NewIntent.PredictedDamage));
	}
}

void UEnemyIntentStatusWidget::RefreshComboReactionIndicator(const FGameplayTagContainer& ActiveEnemyStatuses, const FGameplayTag& PlayerWeaponElement)
{
	const FGameplayTag SoakedTag = FGameplayTag::RequestGameplayTag(FName("Status.Soaked"), false);
	const FGameplayTag CursedTag = FGameplayTag::RequestGameplayTag(FName("Status.Cursed"), false);
	const FGameplayTag ShockedTag = FGameplayTag::RequestGameplayTag(FName("Status.Shocked"), false);
	const FGameplayTag LightningTag = FGameplayTag::RequestGameplayTag(FName("Element.Lightning"), false);

	const bool bEnemyPrimed = ActiveEnemyStatuses.HasTag(SoakedTag) || ActiveEnemyStatuses.HasTag(CursedTag);
	const bool bPlayerHoldsTrigger = PlayerWeaponElement.MatchesTag(ShockedTag) || PlayerWeaponElement.MatchesTag(LightningTag);
	const bool bComboReady = bEnemyPrimed && bPlayerHoldsTrigger;

	if (Image_ComboReadyBanner)
	{
		Image_ComboReadyBanner->SetVisibility(bComboReady
			? ESlateVisibility::HitTestInvisible
			: ESlateVisibility::Collapsed);
	}
}
