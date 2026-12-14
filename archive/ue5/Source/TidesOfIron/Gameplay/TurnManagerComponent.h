#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "TurnManagerComponent.generated.h"

UENUM(BlueprintType)
enum class ETidesTurnPhase : uint8
{
	/** Waiting for a combat encounter to begin */
	OutOfCombat,
	/** Player is acting: movement, attacks, skills, hotbar, weapon swap */
	PlayerTurn,
	/** Enemies resolve their telegraphed intents */
	EnemyTurn
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnPlayerTurnStarted, int32, RoundNumber);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnEnemyTurnStarted, int32, RoundNumber);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnCombatEnded, int32, TotalRounds, bool, bPlayerVictorious);

/**
 * Central turn sequencer for encounter-based action combat.
 * Broadcasts phase changes so systems (lineage dialogue throttle, enemy intents,
 * skill cooldowns) tick exactly once per round instead of self-managing counters.
 */
UCLASS(ClassGroup=(Custom), meta=(BlueprintSpawnableComponent))
class TIDESOFIRON_API UTurnManagerComponent : public UActorComponent
{
	GENERATED_BODY()

public:
	UTurnManagerComponent();

	/** Starts a new encounter: resets round counter and enters the Player phase */
	UFUNCTION(BlueprintCallable, Category = "Tides|Turns")
	void BeginCombat();

	/** Ends the encounter and returns to OutOfCombat */
	UFUNCTION(BlueprintCallable, Category = "Tides|Turns")
	void EndCombat(bool bPlayerVictorious);

	/**
	 * Advances the phase: PlayerTurn -> EnemyTurn -> next round PlayerTurn.
	 * Call this from your input layer when the player ends their action budget.
	 */
	UFUNCTION(BlueprintCallable, Category = "Tides|Turns")
	void AdvanceTurn();

	UFUNCTION(BlueprintPure, Category = "Tides|Turns")
	int32 GetCurrentRound() const { return CurrentRound; }

	UFUNCTION(BlueprintPure, Category = "Tides|Turns")
	ETidesTurnPhase GetPhase() const { return Phase; }

	UFUNCTION(BlueprintPure, Category = "Tides|Turns")
	bool IsInCombat() const { return Phase != ETidesTurnPhase::OutOfCombat; }

	/** Fired when the player phase begins (round counter already incremented) */
	UPROPERTY(BlueprintAssignable, Category = "Tides|Turns|Events")
	FOnPlayerTurnStarted OnPlayerTurnStarted;

	/** Fired when the enemy phase begins; wire enemy intent resolution here */
	UPROPERTY(BlueprintAssignable, Category = "Tides|Turns|Events")
	FOnEnemyTurnStarted OnEnemyTurnStarted;

	/** Fired when the encounter ends */
	UPROPERTY(BlueprintAssignable, Category = "Tides|Turns|Events")
	FOnCombatEnded OnCombatEnded;

private:
	/** Rounds elapsed in the current encounter (0 while OutOfCombat) */
	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Tides|Turns", meta = (AllowPrivateAccess = "true"))
	int32 CurrentRound = 0;

	UPROPERTY(VisibleInstanceOnly, BlueprintReadOnly, Category = "Tides|Turns", meta = (AllowPrivateAccess = "true"))
	ETidesTurnPhase Phase = ETidesTurnPhase::OutOfCombat;
};
