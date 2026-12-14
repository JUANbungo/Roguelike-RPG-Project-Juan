#include "UI/LoadingScreenWidget.h"
#include "Components/ProgressBar.h"
#include "Components/TextBlock.h"
#include "Components/Image.h"

void ULoadingScreenWidget::NativeConstruct()
{
	Super::NativeConstruct();

	if (ProgressBar_Loading)
	{
		ProgressBar_Loading->SetPercent(0.0f);
	}

	if (Anim_LoadingPulse)
	{
		PlayAnimation(Anim_LoadingPulse, 0.0f, 0);
	}
}

void ULoadingScreenWidget::SetLoadingProgress(float NormalizedProgress)
{
	if (ProgressBar_Loading)
	{
		ProgressBar_Loading->SetPercent(FMath::Clamp(NormalizedProgress, 0.0f, 1.0f));
	}
}

void ULoadingScreenWidget::SetLoadingTip(const FText& TipText)
{
	if (Text_LoadingTip)
	{
		Text_LoadingTip->SetText(TipText);
	}
}

void ULoadingScreenWidget::SetTargetLevelName(FName LevelName)
{
	if (Text_TargetLevel)
	{
		Text_TargetLevel->SetText(FText::Format(
			NSLOCTEXT("TidesOfIron", "TravelingTo", "Traveling to {0}"),
			FText::FromName(LevelName)));
	}
}
