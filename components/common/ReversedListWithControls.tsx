import { layoutAnimationsDuration } from "@/constants/animations";
import { useGlobalStyleStore } from "@/stores/globalStyles";
import { useVirtualKeyboard } from "@/stores/virtualKeyboard";
import { FlashList } from "@shopify/flash-list";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import Text from "./Text";
import { layoutCardLikeBackgroundOpacity } from "@/constants/colors";
import { ArrowDeco } from "../deco/ArrowDeco";
import Button from "./Button";
import {
  GestureHandlerRootView,
  TextInput,
} from "react-native-gesture-handler";
import { SearchIcon } from "../deco/SearchIcon";
import { View } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { EditDeco } from "../deco/EditDeco";
import { TessStatusType } from "@/constants/CommonTypes";
//@ts-ignore
import FuzzySearch from "fuzzy-search";
import { AddIcon } from "../deco/AddIcon";
import { Dropdown } from "../deco/Dropdown";

type ReversedListWithControlsProps = {
  data: any[];
  renderItem: (item: any) => React.ReactNode;
  showBackButton: boolean;
  onBackButtonClick: () => void;
  showSearchBar: boolean;
  searchKeys?: string[];
  showActionButton?: boolean;
  onActionButtonClick?: () => void;
  extraData?: any;
  ItemSeparatorComponent?: React.ComponentType<any>;
  estimatedItemSize?: number;
  searchBarPlaceholder?: string;
  backButtonLabel?: string;
  showBackButtonIcon?: boolean;
};

function ReversedListWithControls({
  data,
  renderItem,
  showBackButton,
  onBackButtonClick,
  showSearchBar,
  searchKeys,
  showActionButton = false,
  extraData,
  onActionButtonClick = () => {},
  ItemSeparatorComponent,
  backButtonLabel = "Back",
  showBackButtonIcon = true,
  estimatedItemSize = 55,
  searchBarPlaceholder = "Search",
}: ReversedListWithControlsProps) {
  const globalStyle = useGlobalStyleStore();
  const virtualKeyboardApi = useVirtualKeyboard();
  const [currentData, setCurrentData] = useState<any[]>(data);
  const [searchFilter, setSearchFilter] = useState<string>("");
  const searcher = useCallback(() => {
    const searcher = new FuzzySearch(data, searchKeys ? searchKeys : [], {
      caseSensitive: false,
      sort: true,
    });
    return searcher;
  }, [data]);

  useEffect(() => {
    if (searchFilter.length > 0) {
      const results = searcher().search(searchFilter);
      setCurrentData(results);
    } else {
      setCurrentData(data);
    }
  }, [searchFilter, data]);

  const customFadeInUp = useCallback((duration: number) => {
    return FadeInUp.duration(duration);
  }, []);

  const customFadeInDown = useCallback((duration: number) => {
    return FadeInDown.duration(duration);
  }, []);

  return (
    <Animated.View
      style={{
        width: "100%",
        borderRadius: globalStyle.globalStyle.borderRadius,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        bottom: 0,
        flexGrow: 1,
      }}
    >
      {virtualKeyboardApi.isVisible && (
        <Animated.View
          style={{
            height: virtualKeyboardApi.keyboardHeight,
            width: "100%",
          }}
        ></Animated.View>
      )}
      <Animated.View
        style={{
          position: "relative",
          width: "100%",
          top: "0%",
          flexGrow: 1,
          marginBottom: 2,
        }}
      >
        {currentData.length > 0 ? (
          <FlashList
            extraData={extraData}
            inverted={true}
            data={currentData}
            estimatedItemSize={estimatedItemSize}
            renderItem={renderItem}
            ItemSeparatorComponent={ItemSeparatorComponent}
          />
        ) : (
          <Text
            backgroundColor={
              globalStyle.globalStyle.color + layoutCardLikeBackgroundOpacity
            }
            label="No items to show"
            style={{
              width: "65%",
              height: 40,
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: [{ translateX: "-50%" }, { translateY: "-50%" }],
            }}
          ></Text>
        )}
      </Animated.View>
      <Animated.View
        entering={customFadeInDown(layoutAnimationsDuration)}
        style={{
          marginTop: 10,
          paddingTop: 10,
          borderTopColor: globalStyle.globalStyle.colorAccent + "80",
          borderTopWidth: 1,
          height: 70,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: 10,
        }}
      >
        {showBackButton && (
          <Button
            style={{
              height: "100%",
              width: "20%",
              marginBottom: 0,
              borderTopWidth: 0,
              borderBottomWidth: 0,
              bottom: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
            label={showBackButtonIcon === false ? backButtonLabel : ""}
            onClick={onBackButtonClick}
          >
            {showBackButtonIcon && (
              <Dropdown style={{ transform: [{ rotate: "90deg" }] }}></Dropdown>
            )}
          </Button>
        )}
        <View
          style={{
            flexGrow: 1,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <TextInput
            textAlign="left"
            placeholder={searchBarPlaceholder}
            onChange={(e) => {
              const text = e.nativeEvent.text;
              setSearchFilter(text);
            }}
            placeholderTextColor={globalStyle.globalStyle.textColorAccent}
            style={{
              color: globalStyle.globalStyle.textColor,
              height: "100%",
              marginBottom: 0,
              fontSize: globalStyle.globalStyle.regularMobileFont,
              bottom: 0,
              paddingLeft: 30,
              borderRadius: globalStyle.globalStyle.borderRadius,
              display: "flex",
              borderColor: globalStyle.globalStyle.color,
              borderWidth: 1,
              backgroundColor: globalStyle.globalStyle.color + "20",
            }}
          ></TextInput>
          <SearchIcon
            style={{ position: "absolute", left: 8, zIndex: -1 }}
          ></SearchIcon>
        </View>
        {showActionButton && (
          <Button
            onClick={showActionButton ? onActionButtonClick : () => {}}
            style={{
              height: "100%",
              width: "20%",
              display: "flex",
              borderTopWidth: 0,
              borderBottomWidth: 0,
              justifyContent: "center",
              alignItems: "center",
            }}
            label=""
          >
            <View
              style={{
                position: "absolute",
                width: "100%",
                borderRadius: globalStyle.globalStyle.borderRadius,
                height: "100%",
              }}
            ></View>
            <AddIcon
              color={globalStyle.globalStyle.color}
              height={20}
              width={20}
            ></AddIcon>
          </Button>
        )}
      </Animated.View>
      {virtualKeyboardApi.isVisible && (
        <Animated.View style={{ height: 25, width: "100%" }}></Animated.View>
      )}
    </Animated.View>
  );
}

export default ReversedListWithControls;
