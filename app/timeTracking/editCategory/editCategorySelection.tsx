import { ActivityIndicator, StyleSheet, View } from "react-native";
import { ThemedView } from "@/components/ThemedView";
import ReversedListWithControls from "@/components/common/ReversedListWithControls";
import { useFeatureConfigs } from "@/stores/featureConfigs";
import { useCallback, useState } from "react";
import Button from "@/components/common/Button";
import { ARCCategoryType, ARCTasksType } from "@/constants/CommonTypes";
import { router } from "expo-router";
import { useTimeTrackingSelectedActivity } from "@/stores/viewState/timeTrackingSelectedActivity";
import { v4 } from "uuid";
import { dataRetrivalApi } from "@/stores/dataRetriavalApi";
import { EditDeco } from "@/components/deco/EditDeco";
import { useGlobalStyleStore } from "@/stores/globalStyles";
import { TrashIcon } from "@/components/deco/TrashIcon";
import Text from "@/components/common/Text";
import Animated, { FadeIn } from "react-native-reanimated";
import { featureConfigListFadeInAnimationDuration } from "@/constants/animations";

function EditCategorySelection() {
  const timeTrackingFeatureConfig = useFeatureConfigs(
    (s) => s.timeTrackingFeatureConfig,
  );

  const globalStyle = useGlobalStyleStore().globalStyle;
  const [selectionIndex, setSelectionIndex] = useState<number | null>(null);
  const createNewCategory = useCallback(() => {
    const newCategory: ARCCategoryType = {
      itme: {
        categoryID: `CID-${v4()}`,
        deleted: false,
        name: `New Category ${Date.now()}`,
        version: "0.1.0",
      },
      type: "taskCategory",
    };

    const dataRetrivalAPI = dataRetrivalApi.getState();

    const updatedTimeTracking = [...timeTrackingFeatureConfig, newCategory];
    const featureConfigApi = useFeatureConfigs.getState();
    featureConfigApi.setTimeTrackingFeatureConfig(updatedTimeTracking);

    const selectedCategoryToEditApi =
      useTimeTrackingSelectedActivity.getState();

    selectedCategoryToEditApi.setCategoryToEdit(newCategory);

    dataRetrivalAPI
      .appendFeatureConfigEntry("timeTracking", newCategory)
      .then((r) => {
        router.push("/timeTracking/editCategory/editCategory");
      })
      .catch((e) => {
        console.error("Error creating new activity:", e);
      });
  }, [timeTrackingFeatureConfig]);

  const deleteCategory = useCallback(async (categoryId: string) => {
    const currentTimeTrackingFeatureConfig =
      useFeatureConfigs.getState().timeTrackingFeatureConfig;

    const categoryToUpdateIndex = currentTimeTrackingFeatureConfig.findIndex(
      (category: ARCCategoryType) =>
        (category.itme.categoryID === categoryId ||
          category.itme.id === categoryId) &&
        category.type === "taskCategory",
    );

    if (categoryToUpdateIndex === -1) {
      return;
    }

    const categoryToUpdate =
      currentTimeTrackingFeatureConfig[categoryToUpdateIndex];

    categoryToUpdate.itme.deleted = true;

    currentTimeTrackingFeatureConfig[categoryToUpdateIndex] = categoryToUpdate;

    const idKeyToUse =
      typeof categoryToUpdate.itme.categoryID === "string"
        ? "categoryID"
        : "id";

    const deletionRes = await dataRetrivalApi
      .getState()
      .modifyFeatureConfig(
        "timeTracking",
        ["itme", idKeyToUse],
        categoryId,
        categoryToUpdate,
        "replace",
      );

    if (deletionRes.status === "success") {
      useFeatureConfigs
        .getState()
        .setTimeTrackingFeatureConfig(currentTimeTrackingFeatureConfig);
    }
  }, []);

  const renderItem = useCallback(
    (item: { index: number; item: ARCCategoryType }) => {
      const category: ARCCategoryType = item.item;
      const isSelected = selectionIndex === item.index;
      return (
        <Button
          onLongPress={() => {
            setSelectionIndex(item.index);
          }}
          onClick={() => {
            if (isSelected === null) {
              const selectedActivityToEditApi =
                useTimeTrackingSelectedActivity.getState();
              selectedActivityToEditApi.setCategoryToEdit(category);
              router.push("/timeTracking/editCategory/editCategory");
            } else {
              setSelectionIndex(null);
            }
          }}
          textStyle={{ textAlign: "left", paddingLeft: 10 }}
          style={{
            width: "100%",
            height: 65,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          label={category.itme?.name}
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
                  setSelectionIndex(null);
                  deleteCategory(
                    category.itme?.categoryID
                      ? category.itme?.categoryID
                      : category.itme.id,
                  );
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
              color={globalStyle.color}
              width={35}
              height={35}
              style={{ position: "absolute", right: 10, zIndex: -1 }}
            ></EditDeco>
          )}
        </Button>
      );
    },
    [selectionIndex],
  );

  const separator = useCallback(() => {
    return <View style={{ height: 5 }}></View>;
  }, []);

  return (
    <>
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
          <ReversedListWithControls
            showBackButton={true}
            extraData={{ timeTrackingFeatureConfig, selectionIndex }}
            estimatedItemSize={65}
            showActionButton={true}
            onActionButtonClick={createNewCategory}
            ItemSeparatorComponent={separator}
            renderItem={(item) => {
              return renderItem(item);
            }}
            showSearchBar={true}
            searchKeys={["itme.name"]}
            onBackButtonClick={() => {
              router.back();
            }}
            data={timeTrackingFeatureConfig.filter(
              (r: ARCCategoryType) =>
                r.type === "taskCategory" && r.itme.deleted === false,
            )}
          ></ReversedListWithControls>
        </Animated.View>
      </ThemedView>
    </>
  );
}
export default EditCategorySelection;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingLeft: 5,
    paddingRight: 5,
    gap: 5,
    top: 0,
  },
});
