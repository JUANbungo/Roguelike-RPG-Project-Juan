#include "Gameplay/CharacterAppearanceComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"

UCharacterAppearanceComponent::UCharacterAppearanceComponent()
{
	PrimaryComponentTick.bCanEverTick = false;
}

void UCharacterAppearanceComponent::InitializeModularMeshes(
	USkeletalMeshComponent* InBaseBodyMesh,
	USkeletalMeshComponent* InHeadMesh,
	USkeletalMeshComponent* InHairMesh)
{
	BaseBodyMesh = InBaseBodyMesh;
	HeadMesh = InHeadMesh;
	HairMesh = InHairMesh;

	// Sync modular head and hair skeletons to the BaseBody animation blueprint
	if (BaseBodyMesh.IsValid())
	{
		if (HeadMesh.IsValid())
		{
			HeadMesh->SetLeaderPoseComponent(BaseBodyMesh.Get());
		}
		if (HairMesh.IsValid())
		{
			HairMesh->SetLeaderPoseComponent(BaseBodyMesh.Get());
		}
	}

	ApplyAppearanceData(CurrentAppearance);
}

void UCharacterAppearanceComponent::ApplyAppearanceData(const FCharacterAppearanceData& NewData)
{
	CurrentAppearance = NewData;

	// Enforce hard safe clamps so animations and weapon IK never break
	CurrentAppearance.HeightNormalized = FMath::Clamp(CurrentAppearance.HeightNormalized, 0.0f, 1.0f);
	CurrentAppearance.WeightNormalized = FMath::Clamp(CurrentAppearance.WeightNormalized, 0.0f, 1.0f);
	CurrentAppearance.ChestSizeNormalized = FMath::Clamp(CurrentAppearance.ChestSizeNormalized, 0.0f, 0.85f);

	// 1. Scale overall height between 0.90x (152cm) and 1.12x (192cm)
	const float HeightScale = FMath::Lerp(0.90f, 1.12f, CurrentAppearance.HeightNormalized);

	if (BaseBodyMesh.IsValid())
	{
		BaseBodyMesh->SetRelativeScale3D(FVector(HeightScale));

		// 2. Apply Weight morph targets (Lean vs Heavy)
		const float LeanWeight = FMath::Clamp((0.5f - CurrentAppearance.WeightNormalized) * 2.0f, 0.0f, 1.0f);
		const float HeavyWeight = FMath::Clamp((CurrentAppearance.WeightNormalized - 0.5f) * 2.0f, 0.0f, 1.0f);
		BaseBodyMesh->SetMorphTarget(FName("MT_Body_Lean"), LeanWeight);
		BaseBodyMesh->SetMorphTarget(FName("MT_Body_Heavy"), HeavyWeight);

		// 3. Apply Chest / Bust morph target (clamped at 0.85f)
		BaseBodyMesh->SetMorphTarget(FName("MT_Chest_Scale"), CurrentAppearance.ChestSizeNormalized);

		// 4. Apply Skin Tone & Censor Undergarment parameter on dynamic material
		BaseBodyMesh->SetVectorParameterValueOnMaterials(FName("SkinTint"), FVector(CurrentAppearance.SkinTone));
		BaseBodyMesh->SetScalarParameterValueOnMaterials(
			FName("ShowCensorUndergarments"),
			CurrentAppearance.bEnforceUndergarmentCensor ? 1.0f : 0.0f
		);
	}

	if (HeadMesh.IsValid())
	{
		HeadMesh->SetRelativeScale3D(FVector(HeightScale));
		HeadMesh->SetVectorParameterValueOnMaterials(FName("SkinTint"), FVector(CurrentAppearance.SkinTone));
		HeadMesh->SetVectorParameterValueOnMaterials(FName("IrisColor"), FVector(CurrentAppearance.EyeColor));
	}

	if (HairMesh.IsValid())
	{
		HairMesh->SetRelativeScale3D(FVector(HeightScale));

		if (TObjectPtr<USkeletalMesh>* FoundHair = HairstyleMeshMap.Find(CurrentAppearance.HairstyleRowID))
		{
			if (*FoundHair)
			{
				HairMesh->SetSkeletalMesh(*FoundHair);
			}
		}
		HairMesh->SetVectorParameterValueOnMaterials(FName("HairTint"), FVector(CurrentAppearance.HairColor));
	}

	OnAppearanceUpdated.Broadcast(CurrentAppearance);
}

void UCharacterAppearanceComponent::SetHeightSlider(float NormalizedValue)
{
	CurrentAppearance.HeightNormalized = FMath::Clamp(NormalizedValue, 0.0f, 1.0f);
	ApplyAppearanceData(CurrentAppearance);
}

void UCharacterAppearanceComponent::SetWeightSlider(float NormalizedValue)
{
	CurrentAppearance.WeightNormalized = FMath::Clamp(NormalizedValue, 0.0f, 1.0f);
	ApplyAppearanceData(CurrentAppearance);
}

void UCharacterAppearanceComponent::SetChestSizeSlider(float NormalizedValue)
{
	// Hard cap at 0.85 to protect chestplate and weapon-draw clearances
	CurrentAppearance.ChestSizeNormalized = FMath::Clamp(NormalizedValue, 0.0f, 0.85f);
	ApplyAppearanceData(CurrentAppearance);
}

void UCharacterAppearanceComponent::SetHairAndEyes(
	FName NewHairID,
	FLinearColor NewHairColor,
	FName NewEyeID,
	FLinearColor NewEyeColor)
{
	CurrentAppearance.HairstyleRowID = NewHairID;
	CurrentAppearance.HairColor = NewHairColor;
	CurrentAppearance.EyeStyleRowID = NewEyeID;
	CurrentAppearance.EyeColor = NewEyeColor;
	ApplyAppearanceData(CurrentAppearance);
}

void UCharacterAppearanceComponent::UpdateArmorCensorMask(bool bHasChestArmorEquipped, bool bHasLegArmorEquipped)
{
	if (!BaseBodyMesh.IsValid())
	{
		return;
	}

	// Always keep undergarments active when starting naked in Character Creation or when armor is unequipped
	const bool bShowCensorWrap = CurrentAppearance.bEnforceUndergarmentCensor && (!bHasChestArmorEquipped || !bHasLegArmorEquipped);
	BaseBodyMesh->SetScalarParameterValueOnMaterials(FName("ShowCensorUndergarments"), bShowCensorWrap ? 1.0f : 0.0f);
	BaseBodyMesh->SetScalarParameterValueOnMaterials(FName("MaskTorsoUnderArmor"), bHasChestArmorEquipped ? 1.0f : 0.0f);
	BaseBodyMesh->SetScalarParameterValueOnMaterials(FName("MaskLegsUnderArmor"), bHasLegArmorEquipped ? 1.0f : 0.0f);
}
