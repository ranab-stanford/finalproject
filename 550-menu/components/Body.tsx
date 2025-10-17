import React, { useState } from 'react';
import { View, StyleSheet, Dimensions, FlatList, Text } from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import menu from '../data/menu.json';

const windowHeight = Dimensions.get('window').height;
const windowWidth = Dimensions.get('window').width;

export default function Body() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'>('monday');
  const [items, setItems] = useState([
    { label: 'Monday', value: 'monday' },
    { label: 'Tuesday', value: 'tuesday' },
    { label: 'Wednesday', value: 'wednesday' },
    { label: 'Thursday', value: 'thursday' },
    { label: 'Friday', value: 'friday' },
    { label: 'Saturday', value: 'saturday' },
    { label: 'Sunday', value: 'sunday' },
  ]);

  const [openMeal, setOpenMeal] = useState(false);
  const [meal, setMeal] = useState<'lunch' | 'dinner'>('lunch');
  const [meals, setMeals] = useState([
    { label: 'Lunch', value: 'lunch' },
    { label: 'Dinner', value: 'dinner' },
  ]);
  
  const dishes = menu?.[value]?.[meal] ?? []; 

  return (
    <View style={styles.body}>
      <View style={[styles.pickerWrapper, { zIndex: 2000, elevation: 2000 }]}>
        <DropDownPicker
          open={open}
          value={value}
          items={items}
          setOpen={setOpen}
          setValue={setValue}
          setItems={setItems}
          listMode="SCROLLVIEW"
          dropDownDirection="AUTO"
          dropDownContainerStyle={{
            maxHeight: windowHeight * 0.4,
            zIndex: 2000,
            elevation: 2000,
          }}
          onOpen={() => setOpenMeal(false)}
        />
      </View>
      
      <View style={[styles.pickerWrapper, { zIndex: 1000, elevation: 1000 }]}>
        <DropDownPicker 
          open={openMeal}
          value={meal}
          items={meals}
          setOpen={setOpenMeal}
          setValue={setMeal}
          setItems={setMeals}
          listMode="SCROLLVIEW"
          dropDownDirection="AUTO"
          dropDownContainerStyle={{
            maxHeight: windowHeight * 0.35,
            zIndex: 1000,
            elevation: 1000,
          }}
          onOpen={() => setOpen(false)}
        />
      </View>

      <Text style={styles.menuTitle}>
        {`${value.charAt(0).toUpperCase() + value.slice(1)} ${meal.charAt(0).toUpperCase() + meal.slice(1)} Menu`}
      </Text>

      <FlatList
        data={dishes}
        keyExtractor={(_item, idx) => `${value}-${meal}-${idx}`}
        renderItem={({ item }) => (
          <View style={styles.dishBox}>
            <Text style={styles.dishText}>{item}</Text>
          </View>
        )}
        style={{ width: '90%', marginTop: 10 }}
        ListEmptyComponent={<Text style={styles.empty}>No items listed.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    marginTop: 16,
  },
  pickerWrapper: {
    width: '90%',
    alignSelf: 'center',
    marginTop: 12,
    position: 'relative',
  },
  dish: {
    fontSize: 16,
    marginVertical: 4,
  },
  empty: {
    fontStyle: 'italic',
    color: '#666',
    marginTop: 8,
  },
  dishBox: {
    width: windowWidth * 0.9,
    borderWidth: 4,
    borderColor: 'black',
    borderRadius: 10,
    marginVertical: 4,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  dishText: {
    fontSize: 16,
    fontFamily: 'papyrus',
  },
  menuTitle: {
    marginTop: 20,
    fontSize: 20,
    fontFamily: 'papyrus',
    textTransform: 'capitalize',
  },
});
