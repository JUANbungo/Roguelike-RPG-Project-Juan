#include "System/TidesSaveManager.h"

#include "Kismet/GameplayStatics.h"

bool UTidesSaveManager::SaveToSlot(UTidesSaveGame* SaveObject, FName SlotName)
{
	if (!SaveObject)
	{
		return false;
	}

	SaveObject->SavedAtUtc = FDateTime::UtcNow();
	return UGameplayStatics::SaveGameToSlot(SaveObject, SlotName.ToString(), 0);
}

UTidesSaveGame* UTidesSaveManager::LoadFromSlot(FName SlotName)
{
	return Cast<UTidesSaveGame>(UGameplayStatics::LoadGameFromSlot(SlotName.ToString(), 0));
}

bool UTidesSaveManager::DoesSaveExist(FName SlotName)
{
	return UGameplayStatics::DoesSaveGameExist(SlotName.ToString(), 0);
}

void UTidesSaveManager::DeleteSave(FName SlotName)
{
	UGameplayStatics::DeleteGameInSlot(SlotName.ToString(), 0);
}
