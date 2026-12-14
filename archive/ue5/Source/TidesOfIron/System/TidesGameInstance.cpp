#include "System/TidesGameInstance.h"
#include "Blueprint/UserWidget.h"
#include "Engine/World.h"
#include "Kismet/GameplayStatics.h"

void UTidesGameInstance::Init()
{
	Super::Init();
	PostLoadMapHandle = FCoreUObjectDelegates::PostLoadMapWithWorld.AddUObject(this, &UTidesGameInstance::HandlePostLoadMap);
}

void UTidesGameInstance::Shutdown()
{
	if (PostLoadMapHandle.IsValid())
	{
		FCoreUObjectDelegates::PostLoadMapWithWorld.Remove(PostLoadMapHandle);
		PostLoadMapHandle.Reset();
	}
	Super::Shutdown();
}

void UTidesGameInstance::ShowPage(FName PageID)
{
	const TSubclassOf<UUserWidget>* PageClass = PageWidgetClasses.Find(PageID);
	if (!PageClass || !*PageClass)
	{
		UE_LOG(LogTemp, Warning, TEXT("TidesGameInstance: no page class registered for '%s'"), *PageID.ToString());
		return;
	}

	CloseActivePage();

	UUserWidget* NewPage = CreateWidget<UUserWidget>(this, *PageClass);
	if (!NewPage)
	{
		return;
	}

	NewPage->AddToViewport(10);
	ActivePage = NewPage;
	ActivePageID = PageID;
}

void UTidesGameInstance::CloseActivePage()
{
	if (ActivePage.IsValid())
	{
		ActivePage->RemoveFromParent();
		ActivePage.Reset();
	}
	ActivePageID = NAME_None;
}

void UTidesGameInstance::TravelToLevelWithLoading(FName LevelName, bool bAbsolute)
{
	ShowLoadingScreen();
	UGameplayStatics::OpenLevel(this, LevelName, bAbsolute);
}

bool UTidesGameInstance::IsLoadingScreenVisible() const
{
	return LoadingScreen.IsValid();
}

void UTidesGameInstance::HandlePostLoadMap(UWorld* LoadedWorld)
{
	HideLoadingScreen();

	if (ActivePageID.IsNone() && !DefaultPageID.IsNone() && PageWidgetClasses.Contains(DefaultPageID))
	{
		ShowPage(DefaultPageID);
	}
}

void UTidesGameInstance::ShowLoadingScreen()
{
	if (LoadingScreen.IsValid() || !LoadingScreenClass)
	{
		return;
	}

	UUserWidget* Screen = CreateWidget<UUserWidget>(this, LoadingScreenClass);
	if (!Screen)
	{
		return;
	}

	Screen->AddToViewport(1000);
	LoadingScreen = Screen;
}

void UTidesGameInstance::HideLoadingScreen()
{
	if (LoadingScreen.IsValid())
	{
		LoadingScreen->RemoveFromParent();
		LoadingScreen.Reset();
	}
}
