import Button from "@/components/common/Button";
import ReversedListWithControls from "@/components/common/ReversedListWithControls";
import Text from "@/components/common/Text";
import TextInput from "@/components/common/TextInput";
import { EditDeco } from "@/components/deco/EditDeco";
import { TrashIcon } from "@/components/deco/TrashIcon";
import { ThemedView } from "@/components/ThemedView";
import { FeatureConfigColorInput } from "@/components/ui/FeatureConfigColorInput";
import FeatureConfigEmptySettingPage from "@/components/ui/FeatureConfigEmptySettingPage";
import { FeatureConfigValueInput } from "@/components/ui/FeatureConfigValueInput";
import { featureConfigListFadeInAnimationDuration } from "@/constants/animations";
import { TessStatusType } from "@/constants/CommonTypes";
import { dataRetrivalApi } from "@/stores/dataRetriavalApi";
import { useFeatureConfigs } from "@/stores/featureConfigs";
import { useGlobalStyleStore } from "@/stores/globalStyles";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { v4 } from "uuid";

function statusEditor() {
  const [isPickingStatus, setIsPickingStatus] = useState(true);
  const globalStyle = useGlobalStyleStore((state) => state.globalStyle);
  const dayPlannerFeatureConfig = useFeatureConfigs(
    (r) => r.dayPlannerFeatureConfig,
  );

  const [statusToEdit, setStatusToEdit] = useState<TessStatusType | null>(null);

  const [longSelectIndex, setLongSelectIndex] = useState<null | number>(null);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        // Prevent default back action
        if (isPickingStatus) {
          return false;
        } else {
          setIsPickingStatus(true);
          setStatusToEdit(null);
          return true;
        }
      };

      BackHandler.addEventListener("hardwareBackPress", onBackPress);

      return () =>
        BackHandler.removeEventListener("hardwareBackPress", onBackPress);
    }, [isPickingStatus]),
  );

  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(
    null,
  );

  const debouncedUpdate = useCallback(
    (updateFn: () => void) => {
      if (debounceTimeout) {
        clearTimeout(debounceTimeout);
      }
      const timeout = setTimeout(() => {
        updateFn();
      }, 300);
      setDebounceTimeout(timeout);
    },
    [debounceTimeout],
  );

  const handleStatusUpdate = useCallback(
    (field: string, value: any, statusId?: string) => {
      debouncedUpdate(() => {
        const dataRetrivalAPI = dataRetrivalApi.getState();
        const newStatus = { ...statusToEdit, [field]: value };

        const statusIndex = dayPlannerFeatureConfig.findIndex(
          (status: TessStatusType) =>
            status.statusID === statusToEdit?.statusID || statusId,
        );
        if (statusIndex === -1) {
          console.error("Status to edit not found in the list.");
        }
        const updatedStatuses = [...dayPlannerFeatureConfig];
        updatedStatuses[statusIndex] = newStatus;
        const featureConfigApi = useFeatureConfigs.getState();
        featureConfigApi.setDayPlannerFeatureConfig(updatedStatuses);
        //@ts-ignore
        setStatusToEdit(newStatus);

        dataRetrivalAPI
          .modifyFeatureConfig(
            "dayPlanner",
            ["statusID"],
            statusToEdit?.statusID || statusId || "",
            newStatus,
            "replace",
          )
          .then((result) => {
            console.log(`Status ${field} updated:`, result);
          })
          .catch((error) => {
            console.error(`Error updating status ${field}:`, error);
          });
      });
    },
    [debouncedUpdate, statusToEdit],
  );

  const getCurrentColors = useCallback(() => {
    function returnDefaultColors() {
      return {
        textColor: globalStyle.textColor,
        color: globalStyle.color,
      };
    }
    const colors = statusToEdit?.colors;
    if (
      colors === "default" ||
      typeof colors !== "object" ||
      colors === undefined
    ) {
      return returnDefaultColors();
    } else {
      const colorSchemeColors = colors[globalStyle.colorScheme];
      if (!colorSchemeColors) {
        return returnDefaultColors();
      }
      const themeColors = colorSchemeColors[globalStyle.theme];
      if (!themeColors) {
        return returnDefaultColors();
      }
      return {
        textColor: themeColors.textColor || globalStyle.textColor,
        color: themeColors.color || globalStyle.color,
      };
    }
  }, [globalStyle.colorScheme, globalStyle.theme, statusToEdit]);

  const createNewStatus = useCallback(() => {
    const newStatus: TessStatusType = {
      statusID: `STID-${v4()}`,
      name: "New Status",
      deleted: false,
      completionEffect: 0,
      version: "0.1.1",
      colors: {
        [globalStyle.colorScheme]: {
          [globalStyle.theme]: {
            color: globalStyle.color,
            textColor: globalStyle.textColor,
          },
        },
      },
    };

    const updatedDayPlannerFeatureConfig = [
      ...dayPlannerFeatureConfig,
      newStatus,
    ];

    const featureConfigApi = useFeatureConfigs.getState();
    featureConfigApi.setDayPlannerFeatureConfig(updatedDayPlannerFeatureConfig);

    const dataRetrivalAPI = dataRetrivalApi.getState();
    dataRetrivalAPI
      .appendFeatureConfigEntry("dayPlanner", newStatus)
      .then((result) => {
        console.log("New status created:", result);
      })
      .catch((error) => {});
  }, [dayPlannerFeatureConfig]);

  const separator = useCallback(() => {
    return <View style={{ height: 10 }}></View>;
  }, []);

  const updateColorValue = useCallback(
    (colorType: "color" | "textColor", value: string) => {
      const colors = statusToEdit?.colors;
      if (colors === "default" || typeof colors !== "object") {
        const newColors = {
          [globalStyle.colorScheme]: {
            [globalStyle.theme]: {
              color: colorType === "color" ? value : getCurrentColors().color,
              textColor:
                colorType === "textColor"
                  ? value
                  : getCurrentColors().textColor,
            },
          },
        };
        handleStatusUpdate("colors", newColors);
        return;
      }
      const colorSchemeColors = colors[globalStyle.colorScheme] || null;
      if (colorSchemeColors === null) {
        const newColors = {
          ...colors,
          [globalStyle.colorScheme]: {
            [globalStyle.theme]: {
              color: colorType === "color" ? value : getCurrentColors().color,
              textColor:
                colorType === "textColor"
                  ? value
                  : getCurrentColors().textColor,
            },
          },
        };
        handleStatusUpdate("colors", newColors);
        return;
      }
      const themeColors = colorSchemeColors[globalStyle.theme] || null;
      if (themeColors === null) {
        const newColors = {
          ...colors,
          [globalStyle.colorScheme]: {
            ...colorSchemeColors,
            [globalStyle.theme]: {
              color: colorType === "color" ? value : getCurrentColors().color,
              textColor:
                colorType === "textColor"
                  ? value
                  : getCurrentColors().textColor,
            },
          },
        };
        handleStatusUpdate("colors", newColors);
        return;
      }
      const newColors = {
        ...colors,
        [globalStyle.colorScheme]: {
          ...colorSchemeColors,
          [globalStyle.theme]: {
            ...themeColors,
            [colorType]: value,
          },
        },
      };
      handleStatusUpdate("colors", newColors);
    },
    [
      statusToEdit,
      globalStyle.colorScheme,
      globalStyle.theme,
      getCurrentColors,
      handleStatusUpdate,
    ],
  );

  return (
    <ThemedView style={{ ...styles.container, height: "100%" }}>
      <Animated.View
        entering={FadeIn.duration(featureConfigListFadeInAnimationDuration)}
        style={{
          flexGrow: 1,
          height: "100%",
          display: "flex",
          width: "100%",
        }}
      >
        {isPickingStatus ? (
          <ReversedListWithControls
            key={dayPlannerFeatureConfig.filter((r) => !r.deleted).length}
            showActionButton={true}
            estimatedItemSize={65}
            ItemSeparatorComponent={separator}
            extraData={longSelectIndex}
            onActionButtonClick={createNewStatus}
            searchKeys={["name"]}
            renderItem={({ item, index }) => {
              const typedItem = item as TessStatusType;
              const isSelected = longSelectIndex === index;
              if (typedItem.deleted) {
                return null;
              }
              return (
                <Button
                  onLongPress={() => {
                    setLongSelectIndex(index);
                  }}
                  textStyle={{ textAlign: "left", paddingLeft: 10 }}
                  onClick={() => {
                    if (isSelected) {
                      setLongSelectIndex(null);
                      return;
                    }
                    setStatusToEdit(typedItem);
                    setIsPickingStatus(false);
                  }}
                  style={{
                    height: 65,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    flexDirection: "row",
                  }}
                  label={typedItem.name}
                >
                  {isSelected ? (
                    <View
                      style={{
                        position: "absolute",
                        right: 0,
                        display: "flex",
                        flexDirection: "row",
                        height: "100%",
                      }}
                    >
                      <Text
                        style={{ marginRight: 12, zIndex: -1 }}
                        fontSize={globalStyle.regularMobileFont}
                        label="Cancel"
                      ></Text>
                      <Button
                        onClick={() => {
                          handleStatusUpdate(
                            "deleted",
                            true,
                            typedItem.statusID,
                          );
                          setLongSelectIndex(null);
                        }}
                        style={{
                          zIndex: 3,
                          width: 80,
                          borderRadius: 0,
                          borderWidth: 0,
                          borderLeftWidth: 1,
                          height: "100%",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <TrashIcon
                          height={25}
                          width={"100%"}
                          color={globalStyle.errorColor}
                        ></TrashIcon>
                      </Button>
                    </View>
                  ) : (
                    <EditDeco
                      height={35}
                      width={35}
                      style={{ position: "absolute", right: 10, zIndex: -1 }}
                    ></EditDeco>
                  )}
                </Button>
              );
            }}
            showBackButton={true}
            onBackButtonClick={() => {
              router.back();
            }}
            showSearchBar={true}
            data={dayPlannerFeatureConfig.filter(
              (r: TessStatusType) => !r.deleted,
            )}
          ></ReversedListWithControls>
        ) : (
          <FeatureConfigEmptySettingPage
            bototmHeaderLabel="Edit Task Status"
            bottomHeaderButtonOnPress={() => {
              setStatusToEdit(null);
              setIsPickingStatus(true);
            }}
          >
            <View
              style={{
                width: "100%",
                height: 55,
                marginBottom: 10,
                display: "flex",
                justifyContent: "center",
                alignItems: "space-between",
                borderWidth: 1,
                borderRadius: globalStyle.borderRadius,
                borderColor: getCurrentColors().color,
              }}
            >
              <TextInput
                defaultValue={"Example Task"}
                onChange={(e) => {}}
                readOnly={true}
                textAlign="left"
                color={getCurrentColors().textColor}
                style={{
                  position: "absolute",
                  left: 0,
                  flexGrow: 1,
                  height: "100%",
                  backgroundColor: "#00000000",
                  borderWidth: 0,
                  width: "64%",
                }}
              ></TextInput>
              <Button
                style={{
                  width: "35%",
                  position: "absolute",
                  right: 10,
                  height: "100%",
                  borderWidth: 0,
                }}
                androidRippleColor={null}
              ></Button>
              <Text
                style={{
                  width: "35%",
                  position: "absolute",
                  right: 10,
                  height: "50%",
                  paddingBottom: 3,
                  paddingTop: 3,
                  zIndex: -1,
                }}
                color={getCurrentColors().textColor}
                label={"Example"}
                backgroundColor={getCurrentColors().color + 35}
                fontSize={15}
              ></Text>
            </View>
            <FeatureConfigValueInput
              value={statusToEdit?.completionEffect.toString() || ""}
              onChange={(e) => {
                handleStatusUpdate("completionEffect", parseFloat(e));
              }}
              inputType="text"
              label="Completion Score"
            ></FeatureConfigValueInput>
            <FeatureConfigColorInput
              value={getCurrentColors().textColor}
              onChange={(e) => {
                updateColorValue("textColor", e);
              }}
              label="Text Color"
            ></FeatureConfigColorInput>
            <FeatureConfigColorInput
              value={getCurrentColors().color}
              onChange={(e) => {
                updateColorValue("color", e);
              }}
              label="Color"
            ></FeatureConfigColorInput>
            <FeatureConfigValueInput
              value={statusToEdit?.name}
              onChange={(e) => {
                handleStatusUpdate("name", e);
              }}
              inputType="text"
              label="Name"
            ></FeatureConfigValueInput>
          </FeatureConfigEmptySettingPage>
        )}
      </Animated.View>
    </ThemedView>
  );
}
export default statusEditor;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingLeft: 5,
    paddingRight: 5,
  },
});
