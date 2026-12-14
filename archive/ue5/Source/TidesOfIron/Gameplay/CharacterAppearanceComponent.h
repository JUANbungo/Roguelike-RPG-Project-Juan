#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "CharacterAppearanceComponent.generated.h"

class USkeletalMeshComponent;
class USkeletalMesh;
class UMaterialInstanceDynamic;

UENUM(BlueprintType)
enum class EBodyFrameType : uint8
{
	Masculine,
	Feminine
};

USTRUCT(BlueprintType)
struct FCharacterAppearanceData
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	EBodyFrameType BodyFrame = EBodyFrameType::Masculine;

	/** Character identity; persisted in UTidesSaveGame and bound in WBP_CharacterCreator */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FString CharacterName;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FName HairstyleRowID = FName("Hair_01");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FLinearColor HairColor = FLinearColor(0.05f, 0.04f, 0.04f, 1.0f);

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FName EyeStyleRowID = FName("Eye_01");

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FLinearColor EyeColor = FLinearColor(0.18f, 0.11f, 0.06f, 1.0f);

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FLinearColor SkinTone = FLinearColor(0.55f, 0.36f, 0.24f, 1.0f);

	/** Normalized 0.0 (152cm) to 1.0 (192cm), default 0.5 (172cm) */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance", meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float HeightNormalized = 0.5f;

	/** Normalized 0.0 (Lean) to 1.0 (Heavy/Muscular), default 0.35 */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance", meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float WeightNormalized = 0.35f;

	/** Normalized 0.0 to 1.0 (clamped internally to 0.85 max to prevent armor clipping) */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance", meta = (ClampMin = "0.0", ClampMax = "1.0"))
	float ChestSizeNormalized = 0.25f;

	/** Keeps woven undergarment layer visible whenever torso/leg armor slots are empty */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	bool bEnforceUndergarmentCensor = true;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnAppearanceUpdated, const FCharacterAppearanceData&, NewAppearance);

UCLASS(ClassGroup=(Custom), meta=(BlueprintSpawnableComponent))
class TIDESOFIRON_API UCharacterAppearanceComponent : public UActorComponent
{
	GENERATED_BODY()

public:
	UCharacterAppearanceComponent();

	/** Binds modular skeletal mesh parts (BaseBody, Head, Hair) to follow MasterLeaderMesh */
	UFUNCTION(BlueprintCallable, Category = "Appearance|Setup")
	void InitializeModularMeshes(
		USkeletalMeshComponent* InBaseBodyMesh,
		USkeletalMeshComponent* InHeadMesh,
		USkeletalMeshComponent* InHairMesh
	);

	/** Applies all clamped morph targets, bone height scaling, colors, and censor masks */
	UFUNCTION(BlueprintCallable, Category = "Appearance")
	void ApplyAppearanceData(const FCharacterAppearanceData& NewData);

	/** Individual slider setters for UMG Character Creator UI */
	UFUNCTION(BlueprintCallable, Category = "Appearance|Sliders")
	void SetHeightSlider(float NormalizedValue);

	UFUNCTION(BlueprintCallable, Category = "Appearance|Sliders")
	void SetWeightSlider(float NormalizedValue);

	UFUNCTION(BlueprintCallable, Category = "Appearance|Sliders")
	void SetChestSizeSlider(float NormalizedValue);

	UFUNCTION(BlueprintCallable, Category = "Appearance|Sliders")
	void SetHairAndEyes(FName NewHairID, FLinearColor NewHairColor, FName NewEyeID, FLinearColor NewEyeColor);

	/** Toggles armor visibility while ensuring private areas stay covered when unequipped */
	UFUNCTION(BlueprintCallable, Category = "Appearance|Equipment")
	void UpdateArmorCensorMask(bool bHasChestArmorEquipped, bool bHasLegArmorEquipped);

	UFUNCTION(BlueprintPure, Category = "Appearance")
	FCharacterAppearanceData GetCurrentAppearance() const { return CurrentAppearance; }

	UPROPERTY(BlueprintAssignable, Category = "Appearance|Events")
	FOnAppearanceUpdated OnAppearanceUpdated;

protected:
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Appearance")
	FCharacterAppearanceData CurrentAppearance;

	UPROPERTY(EditDefaultsOnly, BlueprintReadOnly, Category = "Appearance|Meshes")
	TMap<FName, TObjectPtr<USkeletalMesh>> HairstyleMeshMap;

private:
	TWeakObjectPtr<USkeletalMeshComponent> BaseBodyMesh;
	TWeakObjectPtr<USkeletalMeshComponent> HeadMesh;
	TWeakObjectPtr<USkeletalMeshComponent> HairMesh;
};
