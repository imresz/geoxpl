import unittest
import numpy as np
from rasterio.transform import from_origin
from catchment import contributing_area


class CatchmentTests(unittest.TestCase):
    def fixture(self):
        y, x = np.mgrid[0:181, 0:241]
        height = (100*(1-np.cos((x-60)*np.pi/60))+(181-y)*.3).astype('float32')
        river = (x == 60) & (y > 40) & (y < 160)
        return height, river, from_origin(0, 25000, 120, 120)

    def test_includes_upstream_land_but_not_adjacent_drainage(self):
        height, river, transform = self.fixture()
        mask, info, _, _ = contributing_area(height, river, transform)
        self.assertTrue(mask[20, 50])
        self.assertFalse(mask[60, 180])
        self.assertGreater(mask.sum(), river.sum()*20)
        self.assertTrue(info['touchesCoverageLimit'])
        self.assertGreaterEqual(info['mappedCellMatchShare'], .65)
        self.assertEqual(info['analysisCellMetres'], 120)

    def test_missing_river_elevations_and_empty_river_are_rejected(self):
        height, river, transform = self.fixture()
        with self.assertRaisesRegex(ValueError, 'coverage'):
            contributing_area(height, river & False, transform)
        height[60, 60] = np.nan
        with self.assertRaisesRegex(ValueError, 'coverage'):
            contributing_area(height, river, transform)

    def test_missing_data_is_not_filled_with_invented_heights(self):
        height, river, transform = self.fixture()
        height[:10] = np.nan
        mask, info, _, _ = contributing_area(height, river, transform)
        self.assertFalse(mask[:10].any())
        self.assertTrue(info['touchesCoverageLimit'])
        self.assertLess(info['validElevationShare'], 1)


if __name__ == '__main__':
    unittest.main()
