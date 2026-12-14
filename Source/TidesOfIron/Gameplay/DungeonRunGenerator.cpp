#include "Gameplay/DungeonRunGenerator.h"

UDungeonRunGenerator::UDungeonRunGenerator()
{
	PrimaryComponentTick.bCanEverTick = false;
}

void UDungeonRunGenerator::GenerateRun(int32 Seed)
{
	RoomChain.Reset();
	CurrentDepth = 0;
	RunRandomStream.Initialize(Seed == 0 ? FMath::Rand() : Seed);

	if (!RoomTable)
	{
		OnRunGenerated.Broadcast(RoomChain);
		return;
	}

	const FString Act1Biome = TEXT("Act1_SEA_Ruins");
	const FString Act2Biome = TEXT("Act2_Clockwork_Fortress");

	int32 Depth = 0;
	AppendRoomsOfType(Act1Biome, TEXT("Combat"), CombatRoomsPerAct, Depth);
	Depth += CombatRoomsPerAct;
	AppendRoomsOfType(Act1Biome, TEXT("Shrine"), 1, Depth++);
	AppendRoomsOfType(Act1Biome, TEXT("Boss"), 1, Depth++);

	AppendRoomsOfType(Act2Biome, TEXT("Combat"), CombatRoomsPerAct, Depth);
	Depth += CombatRoomsPerAct;
	AppendRoomsOfType(Act2Biome, TEXT("Elite"), 1, Depth++);
	AppendRoomsOfType(Act2Biome, TEXT("Boss"), 1, Depth++);

	OnRunGenerated.Broadcast(RoomChain);
}

void UDungeonRunGenerator::AppendRoomsOfType(const FString& Biome, const FString& RoomType, int32 Count, int32 DepthBase)
{
	if (!RoomTable || Count <= 0)
	{
		return;
	}

	TArray<FName> MatchingRows;
	for (const TPair<FName, uint8*>& Pair : RoomTable->GetRowMap())
	{
		const FRoguelikeRoomRow* Row = reinterpret_cast<const FRoguelikeRoomRow*>(Pair.Value);
		if (Row && Row->Biome.Equals(Biome) && Row->RoomType.Equals(RoomType))
		{
			MatchingRows.Add(Pair.Key);
		}
	}

	if (MatchingRows.Num() == 0)
	{
		return;
	}

	for (int32 i = 0; i < Count; ++i)
	{
		const int32 PickIndex = MatchingRows.Num() > 1 ? RunRandomStream.RandRange(0, MatchingRows.Num() - 1) : 0;
		const FName PickedRow = MatchingRows[PickIndex];

		FRoomNode Node;
		Node.RoomRowName = PickedRow;
		Node.RoomType = RoomType;
		Node.Biome = Biome;
		Node.DepthIndex = DepthBase + i;
		Node.bCleared = false;
		RoomChain.Add(Node);
	}
}

const FRoomNode* UDungeonRunGenerator::GetCurrentRoom() const
{
	return RoomChain.IsValidIndex(CurrentDepth) ? &RoomChain[CurrentDepth] : nullptr;
}

bool UDungeonRunGenerator::CompleteCurrentRoom()
{
	FRoomNode* Room = RoomChain.IsValidIndex(CurrentDepth) ? &RoomChain[CurrentDepth] : nullptr;
	if (!Room)
	{
		return false;
	}

	Room->bCleared = true;
	++CurrentDepth;
	return IsRunComplete();
}

bool UDungeonRunGenerator::IsRunComplete() const
{
	return CurrentDepth >= RoomChain.Num();
}
