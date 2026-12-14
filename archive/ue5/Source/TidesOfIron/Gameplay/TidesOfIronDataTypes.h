#pragma once

#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "GameplayTagContainer.h"
#include "TidesOfIronDataTypes.generated.h"

USTRUCT(BlueprintType)
struct TIDESOFIRON_API FTidesOfIronDataRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString DisplayName;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString CountryOrFaction;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString Category;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FGameplayTag NativeWeaponTag;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString PrimaryStat;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString ScalingFormula;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString StatThresholdReq;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString ThresholdBonusEffect;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString CorruptedHybridEffect;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString DrawbackOrCost;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Data")
	FString LoreFlavor;
};
