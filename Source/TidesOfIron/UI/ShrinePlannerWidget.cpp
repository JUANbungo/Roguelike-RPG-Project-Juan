#include "UI/ShrinePlannerWidget.h"
#include "Components/Button.h"
#include "Components/TextBlock.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "System/TidesGameInstance.h"

bool UShrinePlannerWidget::BindToPlannerInWorld()
{
	if (!GetWorld())
	{
		return false;
	}

	for (TActorIterator<AActor> It(GetWorld()); It; ++It)
	{
		if (ULineagePlannerComponent* Comp = It->FindComponentByClass<ULineagePlannerComponent>())
		{
			BindToPlanner(Comp);
			return true;
		}
	}

	UE_LOG(LogTemp, Warning, TEXT("ShrinePlannerWidget: no actor with ULineagePlannerComponent found in level"));
	return false;
}

void UShrinePlannerWidget::BindToPlanner(ULineagePlannerComponent* InPlanner)
{
	if (Planner.IsValid())
	{
		Planner->OnPreviewStateChanged.RemoveDynamic(this, &UShrinePlannerWidget::OnPreviewUpdated);
	}

	Planner = InPlanner;

	if (Planner.IsValid())
	{
		Planner->OnPreviewStateChanged.AddDynamic(this, &UShrinePlannerWidget::OnPreviewUpdated);
		RefreshPreview(Planner->CurrentPreview);
	}
}

bool UShrinePlannerWidget::AddPoint(FName StatName)
{
	return Planner.IsValid() && Planner->ModifyPreviewStat(StatName, 1);
}

bool UShrinePlannerWidget::RemovePoint(FName StatName)
{
	return Planner.IsValid() && Planner->ModifyPreviewStat(StatName, -1);
}

void UShrinePlannerWidget::ToggleNode(FName NodeID, FName LineageOrigin)
{
	if (Planner.IsValid())
	{
		Planner->TogglePreviewJobNode(NodeID, LineageOrigin);
	}
}

void UShrinePlannerWidget::ConfirmBuild()
{
	UTidesGameInstance* TidesGI = Cast<UTidesGameInstance>(GetGameInstance());
	if (TidesGI)
	{
		TidesGI->TravelToLevelWithLoading(CombatLevelName);
	}
}

void UShrinePlannerWidget::ReturnToMainMenu()
{
	UTidesGameInstance* TidesGI = Cast<UTidesGameInstance>(GetGameInstance());
	if (TidesGI)
	{
		TidesGI->ShowPage(FName("MainMenu"));
	}
}

void UShrinePlannerWidget::NativeConstruct()
{
	Super::NativeConstruct();

	BindButton(Button_MightPlus, &UShrinePlannerWidget::OnMightPlusClicked);
	BindButton(Button_MightMinus, &UShrinePlannerWidget::OnMightMinusClicked);
	BindButton(Button_AgilityPlus, &UShrinePlannerWidget::OnAgilityPlusClicked);
	BindButton(Button_AgilityMinus, &UShrinePlannerWidget::OnAgilityMinusClicked);
	BindButton(Button_SpiritPlus, &UShrinePlannerWidget::OnSpiritPlusClicked);
	BindButton(Button_SpiritMinus, &UShrinePlannerWidget::OnSpiritMinusClicked);
	BindButton(Button_ResolvePlus, &UShrinePlannerWidget::OnResolvePlusClicked);
	BindButton(Button_ResolveMinus, &UShrinePlannerWidget::OnResolveMinusClicked);

	if (Button_ConfirmBuild)
	{
		Button_ConfirmBuild->OnClicked.AddDynamic(this, &UShrinePlannerWidget::OnConfirmClicked);
	}

	if (Button_BackToMenu)
	{
		Button_BackToMenu->OnClicked.AddDynamic(this, &UShrinePlannerWidget::OnBackClicked);
	}

	BindToPlannerInWorld();
}

void UShrinePlannerWidget::NativeDestruct()
{
	UnbindButton(Button_MightPlus, &UShrinePlannerWidget::OnMightPlusClicked);
	UnbindButton(Button_MightMinus, &UShrinePlannerWidget::OnMightMinusClicked);
	UnbindButton(Button_AgilityPlus, &UShrinePlannerWidget::OnAgilityPlusClicked);
	UnbindButton(Button_AgilityMinus, &UShrinePlannerWidget::OnAgilityMinusClicked);
	UnbindButton(Button_SpiritPlus, &UShrinePlannerWidget::OnSpiritPlusClicked);
	UnbindButton(Button_SpiritMinus, &UShrinePlannerWidget::OnSpiritMinusClicked);
	UnbindButton(Button_ResolvePlus, &UShrinePlannerWidget::OnResolvePlusClicked);
	UnbindButton(Button_ResolveMinus, &UShrinePlannerWidget::OnResolveMinusClicked);

	if (Button_ConfirmBuild)
	{
		Button_ConfirmBuild->OnClicked.RemoveDynamic(this, &UShrinePlannerWidget::OnConfirmClicked);
	}

	if (Button_BackToMenu)
	{
		Button_BackToMenu->OnClicked.RemoveDynamic(this, &UShrinePlannerWidget::OnBackClicked);
	}

	if (Planner.IsValid())
	{
		Planner->OnPreviewStateChanged.RemoveDynamic(this, &UShrinePlannerWidget::OnPreviewUpdated);
	}

	Super::NativeDestruct();
}

void UShrinePlannerWidget::OnConfirmClicked()
{
	ConfirmBuild();
}

void UShrinePlannerWidget::OnBackClicked()
{
	ReturnToMainMenu();
}

void UShrinePlannerWidget::OnPreviewUpdated(const FBuildPreviewState& UpdatedPreview)
{
	RefreshPreview(UpdatedPreview);
}

void UShrinePlannerWidget::ApplyStatChange(FName StatName, int32 Delta)
{
	if (!Planner.IsValid())
	{
		return;
	}

	Planner->ModifyPreviewStat(StatName, Delta);
}

void UShrinePlannerWidget::RefreshPreview(const FBuildPreviewState& Preview)
{
	if (Text_UnspentPoints)
	{
		Text_UnspentPoints->SetText(FText::Format(
			NSLOCTEXT("TidesOfIron", "UnspentPoints", "Unspent offerings: {0}"),
			FText::AsNumber(Preview.UnspentPoints)));
	}

	if (Text_MightValue)
	{
		Text_MightValue->SetText(FText::AsNumber(Preview.PendingMight));
	}

	if (Text_AgilityValue)
	{
		Text_AgilityValue->SetText(FText::AsNumber(Preview.PendingAgility));
	}

	if (Text_SpiritValue)
	{
		Text_SpiritValue->SetText(FText::AsNumber(Preview.PendingSpirit));
	}

	if (Text_ResolveValue)
	{
		Text_ResolveValue->SetText(FText::AsNumber(Preview.PendingResolve));
	}

	if (Text_PathSummary)
	{
		Text_PathSummary->SetText(Preview.bIsHybridPath
			? NSLOCTEXT("TidesOfIron", "PathHybrid", "Wanderer's Path: stat cap 65, second blade unlocked")
			: NSLOCTEXT("TidesOfIron", "PathPure", "Pure Bloodline: stat cap 80, +20% threshold potency"));
	}
}
