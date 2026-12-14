#include "Gameplay/TurnManagerComponent.h"

UTurnManagerComponent::UTurnManagerComponent()
{
	PrimaryComponentTick.bCanEverTick = false;
}

void UTurnManagerComponent::BeginCombat()
{
	CurrentRound = 0;
	Phase = ETidesTurnPhase::PlayerTurn;
	AdvanceTurn();
}

void UTurnManagerComponent::EndCombat(bool bPlayerVictorious)
{
	if (Phase == ETidesTurnPhase::OutOfCombat)
	{
		return;
	}

	const int32 TotalRounds = CurrentRound;
	Phase = ETidesTurnPhase::OutOfCombat;
	CurrentRound = 0;
	OnCombatEnded.Broadcast(TotalRounds, bPlayerVictorious);
}

void UTurnManagerComponent::AdvanceTurn()
{
	if (Phase == ETidesTurnPhase::OutOfCombat)
	{
		return;
	}

	if (Phase == ETidesTurnPhase::PlayerTurn)
	{
		Phase = ETidesTurnPhase::EnemyTurn;
		OnEnemyTurnStarted.Broadcast(CurrentRound);
	}
	else
	{
		++CurrentRound;
		Phase = ETidesTurnPhase::PlayerTurn;
		OnPlayerTurnStarted.Broadcast(CurrentRound);
	}
}
