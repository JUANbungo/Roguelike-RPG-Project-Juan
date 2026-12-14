#include "Gameplay/TidesPrototypeActor.h"
#include "Components/StaticMeshComponent.h"
#include "UObject/ConstructorHelpers.h"
#include "Materials/MaterialInstanceDynamic.h"

ATidesPrototypeActor::ATidesPrototypeActor()
{
	PrimaryActorTick.bCanEverTick = true;

	BodyPrimitiveMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("BodyPrimitiveMesh"));
	BodyPrimitiveMesh->SetupAttachment(RootComponent);
	BodyPrimitiveMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	HeadPrimitiveMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("HeadPrimitiveMesh"));
	HeadPrimitiveMesh->SetupAttachment(BodyPrimitiveMesh);
	HeadPrimitiveMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	WeaponPrimitiveMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("WeaponPrimitiveMesh"));
	WeaponPrimitiveMesh->SetupAttachment(BodyPrimitiveMesh);
	WeaponPrimitiveMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	AccessoryPrimitiveMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("AccessoryPrimitiveMesh"));
	AccessoryPrimitiveMesh->SetupAttachment(BodyPrimitiveMesh);
	AccessoryPrimitiveMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	static ConstructorHelpers::FObjectFinder<UStaticMesh> CylinderAsset(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereAsset(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
	static ConstructorHelpers::FObjectFinder<UStaticMesh> ConeAsset(TEXT("/Engine/BasicShapes/Cone.Cone"));

	if (CylinderAsset.Succeeded()) BodyPrimitiveMesh->SetStaticMesh(CylinderAsset.Object);
	if (SphereAsset.Succeeded()) HeadPrimitiveMesh->SetStaticMesh(SphereAsset.Object);
	if (CubeAsset.Succeeded()) WeaponPrimitiveMesh->SetStaticMesh(CubeAsset.Object);
	if (ConeAsset.Succeeded()) AccessoryPrimitiveMesh->SetStaticMesh(ConeAsset.Object);
}

void ATidesPrototypeActor::OnConstruction(const FTransform& Transform)
{
	Super::OnConstruction(Transform);
	BuildPrototypeVisuals(EntityRole);
}

void ATidesPrototypeActor::BeginPlay()
{
	Super::BeginPlay();
	BuildPrototypeVisuals(EntityRole);
}

void ATidesPrototypeActor::BuildPrototypeVisuals(EPrototypeEntityRole InRole)
{
	EntityRole = InRole;

	BodyPrimitiveMesh->SetRelativeLocation(FVector(0.0f, 0.0f, -10.0f));
	BodyPrimitiveMesh->SetRelativeScale3D(FVector(0.55f, 0.55f, 1.25f));
	HeadPrimitiveMesh->SetRelativeLocation(FVector(0.0f, 0.0f, 75.0f));
	HeadPrimitiveMesh->SetRelativeScale3D(FVector(0.65f, 0.65f, 0.35f));
	WeaponPrimitiveMesh->SetRelativeLocation(FVector(45.0f, 45.0f, 15.0f));
	WeaponPrimitiveMesh->SetRelativeRotation(FRotator(70.0f, 0.0f, 0.0f));
	WeaponPrimitiveMesh->SetRelativeScale3D(FVector(0.12f, 0.12f, 0.95f));
	AccessoryPrimitiveMesh->SetVisibility(false);

	switch (EntityRole)
	{
	case EPrototypeEntityRole::PlayerTestVessel:
		ApplyTintToComponent(BodyPrimitiveMesh, FLinearColor(0.55f, 0.36f, 0.24f));
		ApplyTintToComponent(HeadPrimitiveMesh, FLinearColor(0.60f, 0.40f, 0.28f));
		ApplyTintToComponent(WeaponPrimitiveMesh, FLinearColor(0.15f, 0.85f, 0.55f));
		break;
	case EPrototypeEntityRole::GuideJuanBungo:
		BodyPrimitiveMesh->SetRelativeScale3D(FVector(0.65f, 0.65f, 1.35f));
		ApplyTintToComponent(BodyPrimitiveMesh, FLinearColor(0.04f, 0.04f, 0.05f));
		ApplyTintToComponent(HeadPrimitiveMesh, FLinearColor(0.12f, 0.10f, 0.10f));
		WeaponPrimitiveMesh->SetRelativeLocation(FVector(40.0f, 52.0f, 5.0f));
		WeaponPrimitiveMesh->SetRelativeRotation(FRotator::ZeroRotator);
		WeaponPrimitiveMesh->SetRelativeScale3D(FVector(0.10f, 0.10f, 1.45f));
		ApplyTintToComponent(WeaponPrimitiveMesh, FLinearColor(0.22f, 0.14f, 0.08f));
		AccessoryPrimitiveMesh->SetVisibility(true);
		AccessoryPrimitiveMesh->SetRelativeLocation(FVector(40.0f, 52.0f, 82.0f));
		AccessoryPrimitiveMesh->SetRelativeScale3D(FVector(0.32f, 0.32f, 0.22f));
		ApplyTintToComponent(AccessoryPrimitiveMesh, FLinearColor(0.88f, 0.84f, 0.72f));
		break;
	case EPrototypeEntityRole::MonsterShadowAnito:
		BodyPrimitiveMesh->SetRelativeScale3D(FVector(0.75f, 0.75f, 1.45f));
		ApplyTintToComponent(BodyPrimitiveMesh, FLinearColor(0.08f, 0.09f, 0.12f));
		ApplyTintToComponent(HeadPrimitiveMesh, FLinearColor(0.10f, 0.95f, 0.65f));
		ApplyTintToComponent(WeaponPrimitiveMesh, FLinearColor(0.20f, 0.85f, 0.55f));
		AccessoryPrimitiveMesh->SetVisibility(true);
		AccessoryPrimitiveMesh->SetRelativeLocation(FVector(0.0f, 0.0f, 95.0f));
		AccessoryPrimitiveMesh->SetRelativeScale3D(FVector(0.75f, 0.30f, 0.35f));
		ApplyTintToComponent(AccessoryPrimitiveMesh, FLinearColor(0.28f, 0.20f, 0.14f));
		break;
	case EPrototypeEntityRole::EnemyClockworkKnight:
		BodyPrimitiveMesh->SetRelativeScale3D(FVector(0.85f, 0.85f, 1.40f));
		ApplyTintToComponent(BodyPrimitiveMesh, FLinearColor(0.42f, 0.45f, 0.50f));
		ApplyTintToComponent(HeadPrimitiveMesh, FLinearColor(0.50f, 0.52f, 0.58f));
		ApplyTintToComponent(WeaponPrimitiveMesh, FLinearColor(0.85f, 0.65f, 0.20f));
		AccessoryPrimitiveMesh->SetVisibility(true);
		AccessoryPrimitiveMesh->SetRelativeLocation(FVector(-45.0f, 0.0f, 20.0f));
		AccessoryPrimitiveMesh->SetRelativeScale3D(FVector(0.45f, 0.55f, 0.60f));
		ApplyTintToComponent(AccessoryPrimitiveMesh, FLinearColor(0.85f, 0.62f, 0.18f));
		break;
	}
}

void ATidesPrototypeActor::SetEquippedWeaponVisual(const FGameplayTag& WeaponTag)
{
	const FGameplayTag SEARoot = FGameplayTag::RequestGameplayTag(FName("Weapon.Type.SEA"), false);

	if (WeaponTag.MatchesTag(SEARoot))
	{
		WeaponPrimitiveMesh->SetRelativeScale3D(FVector(0.10f, 0.16f, 0.95f));
		ApplyTintToComponent(WeaponPrimitiveMesh, FLinearColor(0.15f, 0.85f, 0.55f));
	}
	else
	{
		WeaponPrimitiveMesh->SetRelativeScale3D(FVector(0.18f, 0.18f, 1.15f));
		ApplyTintToComponent(WeaponPrimitiveMesh, FLinearColor(0.88f, 0.55f, 0.18f));
	}
}

void ATidesPrototypeActor::ApplyTintToComponent(UStaticMeshComponent* MeshComp, const FLinearColor& Color)
{
	if (!MeshComp) return;

	if (UMaterialInstanceDynamic* DynMat = MeshComp->CreateAndSetMaterialInstanceDynamic(0))
	{
		DynMat->SetVectorParameterValue(FName("Color"), Color);
		DynMat->SetVectorParameterValue(FName("BaseColor"), Color);
	}
}
