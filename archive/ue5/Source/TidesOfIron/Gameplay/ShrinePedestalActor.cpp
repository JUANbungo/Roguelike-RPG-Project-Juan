#include "Gameplay/ShrinePedestalActor.h"
#include "Components/StaticMeshComponent.h"
#include "Gameplay/LineagePlannerComponent.h"

AShrinePedestal::AShrinePedestal()
{
	PrimaryActorTick.bCanEverTick = false;

	PedestalMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("PedestalMesh"));
	RootComponent = PedestalMesh;

	LineagePlanner = CreateDefaultSubobject<ULineagePlannerComponent>(TEXT("LineagePlanner"));
}
