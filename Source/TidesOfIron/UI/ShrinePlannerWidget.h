#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "Gameplay/LineagePlannerComponent.h"
#include "ShrinePlannerWidget.generated.h"

class UButton;
class UTextBlock;
class ULineagePlannerComponent;

UCLASS()
class TIDESOFIRON_API UShrinePlannerWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Shrine|Setup")
	bool BindToPlannerInWorld();

	UFUNCTION(BlueprintCallable, Category = "Shrine|Setup")
	void BindToPlanner(ULineagePlannerComponent* Planner);

	UFUNCTION(BlueprintCallable, Category = "Shrine|Stats")
	bool AddPoint(FName StatName);

	UFUNCTION(BlueprintCallable, Category = "Shrine|Stats")
	bool RemovePoint(FName StatName);

	UFUNCTION(BlueprintCallable, Category = "Shrine|Nodes")
	void ToggleNode(FName NodeID, FName LineageOrigin);

	UFUNCTION(BlueprintCallable, Category = "Shrine|Flow")
	void ConfirmBuild();

	UFUNCTION(BlueprintCallable, Category = "Shrine|Flow")
	void ReturnToMainMenu();

	UFUNCTION()
	void OnPreviewUpdated(const FBuildPreviewState& UpdatedPreview);

protected:
	virtual void NativeConstruct() override;
	virtual void NativeDestruct() override;

	UFUNCTION()
	void OnConfirmClicked();

	UFUNCTION()
	void OnBackClicked();

	UFUNCTION()
	void OnMightPlusClicked() { ApplyStatChange("STR", 1); }

	UFUNCTION()
	void OnMightMinusClicked() { ApplyStatChange("STR", -1); }

	UFUNCTION()
	void OnAgilityPlusClicked() { ApplyStatChange("AGI", 1); }

	UFUNCTION()
	void OnAgilityMinusClicked() { ApplyStatChange("AGI", -1); }

	UFUNCTION()
	void OnSpiritPlusClicked() { ApplyStatChange("SPI", 1); }

	UFUNCTION()
	void OnSpiritMinusClicked() { ApplyStatChange("SPI", -1); }

	UFUNCTION()
	void OnResolvePlusClicked() { ApplyStatChange("RES", 1); }

	UFUNCTION()
	void OnResolveMinusClicked() { ApplyStatChange("RES", -1); }

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_MightPlus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_MightMinus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_AgilityPlus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_AgilityMinus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_SpiritPlus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_SpiritMinus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_ResolvePlus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_ResolveMinus;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_ConfirmBuild;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UButton> Button_BackToMenu;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_UnspentPoints;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_MightValue;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_AgilityValue;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_SpiritValue;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_ResolveValue;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_PathSummary;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Flow")
	FName CombatLevelName = FName("L_CombatArena");

private:
	void ApplyStatChange(FName StatName, int32 Delta);
	void RefreshPreview(const FBuildPreviewState& Preview);

	void BindButton(UButton* Button, void (UShrinePlannerWidget::*Handler)())
	{
		if (Button)
		{
			Button->OnClicked.AddDynamic(this, Handler);
		}
	}

	void UnbindButton(UButton* Button, void (UShrinePlannerWidget::*Handler)())
	{
		if (Button)
		{
			Button->OnClicked.RemoveDynamic(this, Handler);
		}
	}

	TWeakObjectPtr<ULineagePlannerComponent> Planner;
};
