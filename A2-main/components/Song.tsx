import React from "react"; 
import { View, Text, Image, StyleSheet, Dimensions} from "react-native";
import { Track } from "../utils/types";
import millisToMinutesAndSeconds from "../utils/millisToMinutesAndSeconds";
import { Themes } from "../assets/Themes"; 

const width = Dimensions.get('window').width;
const height = Dimensions.get('window').height;

interface SongProps {
    index: number; 
    track: Track; 
}

export default function Song({ index, track }: SongProps) {
    return (
        <View style={styles.container}>
            <View style={styles.leftSide}>
                <Text style={styles.index}>{index + 1}</Text>
                <Image source={{ uri: track.imageUrl }} style={{ width: 64, height: 64 }} />
                <View style={styles.artistTitle}>
                    <Text style={styles.title} numberOfLines={1}>{track.songTitle}</Text>
                    <Text style={styles.artist} numberOfLines={1}>{track.songArtists?.map((artist) => artist.name).join(", ")}</Text>
                </View>
            </View>

            

            <View style={styles.rightSide}>
                <Text style={styles.album} numberOfLines={1}>{track.albumName}</Text>
                <Text style={styles.duration}>{millisToMinutesAndSeconds(track.duration)}</Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row", 
        alignItems: "center", 
        justifyContent: "space-between",
        marginVertical: 8,
        paddingHorizontal: width*0.04,
        width: '100%',
        gap: 10,
    }, 
    index: {
        color: Themes.colors.gray,
        width: 25,
        textAlign: "center",
    },
    leftSide: {
        flexDirection: "row", 
        alignItems: "center", 
        gap: 12,
        flex: 1,
        minWidth: 0,
    }, 
    rightSide: {
        flexDirection: "row", 
        alignItems: "center",
        justifyContent: "space-between",
        width: "30%",
        minWidth: 0,
    },
    title: {
        color: Themes.colors.white,
        fontSize: 14,
        fontWeight: "bold",
    },
    artist: {
        color: Themes.colors.gray,
        fontSize: 12,
    },
    album: {
        color: Themes.colors.white,
        fontSize: 12,
        flex: 1,
        minWidth: 0,
    },
    duration: {
        color: Themes.colors.white,
        fontSize: 12,
        width: 45,
        textAlign: "right",
    },
    artistTitle: {
        flexDirection: "column",
        flex: 1,
        minWidth: 0,
    }
})

// color: Themes.colors.gray