#include "Settings/TidesGameUserSettings.h"
#include "GameFramework/GameUserSettings.h"

UTidesGameUserSettings* UTidesGameUserSettings::GetTidesGameUserSettings()
{
	return Cast<UTidesGameUserSettings>(UGameUserSettings::GetGameUserSettings());
}

void UTidesGameUserSettings::SetSubtitlesEnabled(bool bEnabled)
{
	bSubtitlesEnabled = bEnabled;
	ApplySettings(false);
}
