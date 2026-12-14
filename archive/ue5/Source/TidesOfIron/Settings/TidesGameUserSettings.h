#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameUserSettings.h"
#include "TidesGameUserSettings.generated.h"

UCLASS()
class TIDESOFIRON_API UTidesGameUserSettings : public UGameUserSettings
{
	GENERATED_BODY()

public:
	static UTidesGameUserSettings* GetTidesGameUserSettings();

	UFUNCTION(BlueprintPure, Category = "Tides|Accessibility")
	bool GetSubtitlesEnabled() const { return bSubtitlesEnabled; }

	UFUNCTION(BlueprintCallable, Category = "Tides|Accessibility")
	void SetSubtitlesEnabled(bool bEnabled);

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Accessibility")
	bool bSubtitlesEnabled = true;
};
