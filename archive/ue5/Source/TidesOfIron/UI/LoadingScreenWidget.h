#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "LoadingScreenWidget.generated.h"

class UProgressBar;
class UTextBlock;
class UImage;

UCLASS()
class TIDESOFIRON_API ULoadingScreenWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	UFUNCTION(BlueprintCallable, Category = "Loading|UI")
	void SetLoadingProgress(float NormalizedProgress);

	UFUNCTION(BlueprintCallable, Category = "Loading|UI")
	void SetLoadingTip(const FText& TipText);

	UFUNCTION(BlueprintCallable, Category = "Loading|UI")
	void SetTargetLevelName(FName LevelName);

protected:
	virtual void NativeConstruct() override;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UProgressBar> ProgressBar_Loading;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_LoadingTip;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UTextBlock> Text_TargetLevel;

	UPROPERTY(meta = (BindWidgetOptional))
	TObjectPtr<UImage> Image_Backdrop;

	UPROPERTY(Transient, meta = (BindWidgetAnimOptional))
	TObjectPtr<UWidgetAnimation> Anim_LoadingPulse;
};
