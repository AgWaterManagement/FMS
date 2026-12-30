    /*
     * Returns the centroid [lat, lng] of a GeoJSON Polygon or MultiPolygon feature.
     * @param {Object} geometry - A GeoJSON geometry with coordinates.
     * @returns {[number, number]} - [latitude, longitude] of centroid.
     */
    export function getCentroid(geometry) {
        if (!geometry || !geometry.coordinates) return null;

        let coords = geometry.coordinates;

        // Handle MultiPolygon by using the first polygon
        if (geometry.type === "MultiPolygon") {
            coords = coords[0][0];
        } else if (geometry.type === "Polygon") {
            coords = coords[0];
        } else {
            return null;
        }

        let area = 0, x = 0, y = 0;
        for (let i = 0, len = coords.length, j = len - 1; i < len; j = i++) {
            const [lng1, lat1] = coords[i];
            const [lng2, lat2] = coords[j];
            const f = (lng1 * lat2) - (lng2 * lat1);
            area += f;
            x += (lng1 + lng2) * f;
            y += (lat1 + lat2) * f;
        }
        area = area / 2;
        if (area === 0) {
            // Fallback: return first coordinate
            return [coords[0][1], coords[0][0]];
        }
        x = x / (6 * area);
        y = y / (6 * area);
        // Return as [lat, lng]
        return [y, x];
    }