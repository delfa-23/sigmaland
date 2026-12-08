export function lotPositionForSiteplan(lot, image, primaryImage) {
    const positions = lot.siteplan_positions ?? {};

    if (Object.keys(positions).length > 0) {
        return positions[image] ?? null;
    }

    if (image && image === primaryImage && lot.x_coordinate !== null && lot.y_coordinate !== null) {
        return {
            x_coordinate: lot.x_coordinate,
            y_coordinate: lot.y_coordinate,
            rectangle_width: lot.rectangle_width,
            rectangle_height: lot.rectangle_height,
        };
    }

    return null;
}
