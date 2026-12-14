#pragma once

#include "CoreMinimal.h"
#include "Engine/GameInstance.h"
#include "TidesGameInstance.generated.h"

class UUserWidget;

UCLASS()
class TIDESOFIRON_API UTidesGameInstance : public UGameInstance
{
	GENERATED_BODY()

public:
	virtual void Init() override;
	virtual void Shutdown() override;

	UFUNCTION(BlueprintCallable, Category = "Tides|Pages")
	void ShowPage(FName PageID);

	UFUNCTION(BlueprintCallable, Category = "Tides|Pages")
	void CloseActivePage();

	UFUNCTION(BlueprintPure, Category = "Tides|Pages")
	FName GetActivePageID() const { return ActivePageID; }

	UFUNCTION(BlueprintCallable, Category = "Tides|Loading")
	void TravelToLevelWithLoading(FName LevelName, bool bAbsolute = true);

	UFUNCTION(BlueprintPure, Category = "Tides|Loading")
	bool IsLoadingScreenVisible() const;

protected:
	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides|Pages")
	TMap<FName, TSubclassOf<UUserWidget>> PageWidgetClasses;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides|Pages")
	FName DefaultPageID = FName("MainMenu");

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Tides|Loading")
	TSubclassOf<UUserWidget> LoadingScreenClass;

private:
	UFUNCTION()
	void HandlePostLoadMap(UWorld* LoadedWorld);

	void ShowLoadingScreen();
	void HideLoadingScreen();

	TWeakObjectPtr<UUserWidget> ActivePage;
	FName ActivePageID = NAME_None;

	TWeakObjectPtr<UUserWidget> LoadingScreen;

	FDelegateHandle PostLoadMapHandle;
};
