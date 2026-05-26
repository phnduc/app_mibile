import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
  Text,
  Image,
  TouchableOpacity,
} from 'react-native';

const { width } = Dimensions.get('window');
const BANNER_WIDTH = width - 30;

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  emoji: string;
  image: string;
  description: string;
}

const BANNERS: Banner[] = [
  {
    id: 1,
    title: 'Cà Phê Việt Nam',
    subtitle: 'Hương Vị Truyền Thống',
    emoji: '☕',
    image: 'https://images.pexels.com/photos/2067628/pexels-photo-2067628.jpeg?auto=compress&w=400',
    description: 'Cà phê pha phin nguyên chất, đậm đà',
  },
  {
    id: 2,
    title: 'Cà Phê Máy Espresso',
    subtitle: 'Công Nghệ Hiện Đại',
    emoji: '⚙️',
    image: 'https://images.pexels.com/photos/3020919/pexels-photo-3020919.jpeg?auto=compress&w=400',
    description: 'Espresso chất lượng cao, tinh túy nhất',
  },
  {
    id: 3,
    title: 'Cà Phê Sáng Tạo',
    subtitle: 'Vị Độc Đáo',
    emoji: '✨',
    image: 'https://images.pexels.com/photos/3847454/pexels-photo-3847454.jpeg?auto=compress&w=400',
    description: 'Kết hợp hương vị mới lạ, độc đáo',
  },
];

interface CoffeeBannersCarouselProps {
  colors?: any;
}

export const CoffeeBannersCarousel: React.FC<CoffeeBannersCarouselProps> = ({ colors = {} }) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-scroll effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % BANNERS.length;
        scrollViewRef.current?.scrollTo({
          x: nextIndex * (BANNER_WIDTH + 20),
          animated: true,
        });
        return nextIndex;
      });
    }, 4000); // Auto-scroll every 4 seconds

    return () => clearInterval(interval);
  }, []);

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / (BANNER_WIDTH + 20));
    setCurrentIndex(currentIndex);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {BANNERS.map((banner) => (
          <View
            key={banner.id}
            style={[
              styles.banner,
              {
                width: BANNER_WIDTH,
              },
            ]}
          >
            {/* Background Image */}
            <Image 
              source={{ uri: banner.image }}
              style={styles.backgroundImage}
            />

            {/* Overlay Gradient Effect */}
            <View style={styles.overlay} />

            {/* Content */}
            <View style={styles.content}>
              <Text style={styles.emoji}>{banner.emoji}</Text>
              <Text style={styles.title}>{banner.title}</Text>
              <Text style={styles.subtitle}>{banner.subtitle}</Text>
              <Text style={styles.description}>{banner.description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Pagination Dots */}
      <View style={styles.dotsContainer}>
        {BANNERS.map((_, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dot,
              {
                backgroundColor:
                  index === currentIndex
                    ? colors.accent || '#B67843'
                    : colors.surfaceMuted || '#E8DDD0',
                width: index === currentIndex ? 24 : 8,
              },
            ]}
            onPress={() => {
              scrollViewRef.current?.scrollTo({
                x: index * (BANNER_WIDTH + 20),
                animated: true,
              });
              setCurrentIndex(index);
            }}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 15,
    marginVertical: 8,
    marginBottom: 2,
    zIndex: 1,
    height: 220,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingRight: 15,
  },
  banner: {
    borderRadius: 16,
    marginRight: 20,
    justifyContent: 'space-between',
    height: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  overlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: 16,
  },
  content: {
    padding: 16,
    justifyContent: 'flex-end',
    height: '100%',
    zIndex: 2,
  },
  emoji: {
    fontSize: 32,
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 11,
    color: '#F5F5F5',
    marginBottom: 6,
    fontWeight: '500',
  },
  description: {
    fontSize: 11,
    color: '#FFFFFF',
    lineHeight: 14,
    opacity: 0.95,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    zIndex: 1,
  },
  dot: {
    borderRadius: 4,
    height: 8,
  },
});
