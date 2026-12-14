#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "Engine/DataTable.h"
#include "DungeonRunGenerator.generated.h"

/** Row shape matching Data/DT_RoguelikeRooms.json */
USTRUCT(BlueprintType)
struct FRoguelikeRoomRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString DisplayName;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString Biome;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString RoomType;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString EnvironmentalHazard;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString RoomSize;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString EnemyWave;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString HazardEffect;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString RewardTable;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Room")
	FString LoreFlavor;
};

/** One node on the run's room chain */
USTRUCT(BlueprintType)
struct FRoomNode
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run")
	FName RoomRowName;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run")
	FString RoomType;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run")
	FString Biome;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run")
	int32 DepthIndex = 0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run")
	bool bCleared = false;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnRunGenerated, const TArray<FRoomNode>&, RoomChain);

/**
 * Builds a roguelike run as a deterministic room chain from DT_RoguelikeRooms:
 * per act: Combat -> Combat -> Elite/Shrine -> Boss, seeded so runs are reproducible.
 */
UCLASS(ClassGroup=(Custom), meta=(BlueprintSpawnableComponent))
class TIDESOFIRON_API UDungeonRunGenerator : public UActorComponent
{
	GENERATED_BODY()

public:
	UDungeonRunGenerator();

	/** Generates a fresh run. Seed 0 = fully random; otherwise reproducible. */
	UFUNCTION(BlueprintCallable, Category = "Tides|Run")
	void GenerateRun(int32 Seed);

	UFUNCTION(BlueprintPure, Category = "Tides|Run")
	const TArray<FRoomNode>& GetRoomChain() const { return RoomChain; }

	UFUNCTION(BlueprintPure, Category = "Tides|Run")
	const FRoomNode* GetCurrentRoom() const;

	/** Marks the current room cleared and advances the depth cursor */
	UFUNCTION(BlueprintCallable, Category = "Tides|Run")
	bool CompleteCurrentRoom();

	UFUNCTION(BlueprintPure, Category = "Tides|Run")
	bool IsRunComplete() const;

	/** Fires after GenerateRun with the full chain */
	UPROPERTY(BlueprintAssignable, Category = "Tides|Run|Events")
	FOnRunGenerated OnRunGenerated;

	/** DataTable loaded from Data/DT_RoguelikeRooms.json (FRoguelikeRoomRow) */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run")
	TObjectPtr<UDataTable> RoomTable;

	/** Combat rooms inserted between set-pieces per act */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Tides|Run|Balance")
	int32 CombatRoomsPerAct = 2;

	/** Deterministic RNG exposed for room-internal rolls (drops, hazards) */
	UPROPERTY(BlueprintReadOnly, Category = "Tides|Run")
	FRandomStream RunRandomStream;

private:
	void AppendRoomsOfType(const FString& Biome, const FString& RoomType, int32 Count, int32 DepthBase);

	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Tides|Run", meta = (AllowPrivateAccess = "true"))
	TArray<FRoomNode> RoomChain;

	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Tides|Run", meta = (AllowPrivateAccess = "true"))
	int32 CurrentDepth = 0;
};
