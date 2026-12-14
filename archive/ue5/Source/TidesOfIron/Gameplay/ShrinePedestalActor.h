#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ShrinePedestalActor.generated.h"

class ULineagePlannerComponent;
class UStaticMeshComponent;

UCLASS()
class TIDESOFIRON_API AShrinePedestal : public AActor
{
	GENERATED_BODY()

public:
	AShrinePedestal();

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Shrine")
	TObjectPtr<ULineagePlannerComponent> LineagePlanner;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "Shrine")
	TObjectPtr<UStaticMeshComponent> PedestalMesh;
};
