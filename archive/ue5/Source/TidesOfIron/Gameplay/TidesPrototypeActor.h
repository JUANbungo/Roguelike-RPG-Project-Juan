#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameplayTagContainer.h"
#include "TidesPrototypeActor.generated.h"

class UStaticMeshComponent;

UENUM(BlueprintType)
enum class EPrototypeEntityRole : uint8
{
	PlayerTestVessel,
	GuideJuanBungo,
	MonsterShadowAnito,
	EnemyClockworkKnight
};

UCLASS()
class TIDESOFIRON_API ATidesPrototypeActor : public ACharacter
{
	GENERATED_BODY()

public:
	ATidesPrototypeActor();

	UFUNCTION(BlueprintCallable, Category = "TidesOfIron|Prototype")
	void BuildPrototypeVisuals(EPrototypeEntityRole InRole);

	UFUNCTION(BlueprintCallable, Category = "TidesOfIron|Prototype")
	void SetEquippedWeaponVisual(const FGameplayTag& WeaponTag);

protected:
	virtual void OnConstruction(const FTransform& Transform) override;
	virtual void BeginPlay() override;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "TidesOfIron|Prototype")
	EPrototypeEntityRole EntityRole = EPrototypeEntityRole::PlayerTestVessel;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "TidesOfIron|Prototype")
	TObjectPtr<UStaticMeshComponent> BodyPrimitiveMesh;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "TidesOfIron|Prototype")
	TObjectPtr<UStaticMeshComponent> HeadPrimitiveMesh;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "TidesOfIron|Prototype")
	TObjectPtr<UStaticMeshComponent> WeaponPrimitiveMesh;

	UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "TidesOfIron|Prototype")
	TObjectPtr<UStaticMeshComponent> AccessoryPrimitiveMesh;

private:
	void ApplyTintToComponent(UStaticMeshComponent* MeshComp, const FLinearColor& Color);
};
