#include "UI/MainMenuWidget.h"
#include "Components/Button.h"
#include "Components/TextBlock.h"
#include "Kismet/KismetSystemLibrary.h"
#include "System/TidesGameInstance.h"

void UMainMenuWidget::NativeConstruct()
{
	Super::NativeConstruct();

	if (Button_StartGame)
	{
		Button_StartGame->OnClicked.AddDynamic(this, &UMainMenuWidget::OnStartClicked);
	}

	if (Button_QuitGame)
	{
		Button_QuitGame->OnClicked.AddDynamic(this, &UMainMenuWidget::OnQuitClicked);
	}
}

void UMainMenuWidget::NativeDestruct()
{
	if (Button_StartGame)
	{
		Button_StartGame->OnClicked.RemoveDynamic(this, &UMainMenuWidget::OnStartClicked);
	}

	if (Button_QuitGame)
	{
		Button_QuitGame->OnClicked.RemoveDynamic(this, &UMainMenuWidget::OnQuitClicked);
	}

	Super::NativeDestruct();
}

void UMainMenuWidget::OnStartClicked()
{
	UTidesGameInstance* TidesGI = Cast<UTidesGameInstance>(GetGameInstance());
	if (TidesGI)
	{
		TidesGI->ShowPage(ShrinePageID);
	}
}

void UMainMenuWidget::OnQuitClicked()
{
	UKismetSystemLibrary::QuitGame(this, GetOwningPlayer(), EQuitPreference::Quit, false);
}
